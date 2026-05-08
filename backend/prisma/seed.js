const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const ROOT_EMAIL = 'root@github-demo.local';
const ROOT_PASSWORD = 'RootDemo123!';
const OWNER_EMAIL = 'owner@demo-client.local';
const OWNER_PASSWORD = 'DemoClient123!';

async function main() {
  console.log('Resetting database data...');

  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.supportTicket.deleteMany(),
    prisma.alertEvent.deleteMany(),
    prisma.checkResult.deleteMany(),
    prisma.monitor.deleteMany(),
    prisma.user.deleteMany(),
    prisma.rootUser.deleteMany(),
    prisma.clientAccount.deleteMany(),
  ]);

  const [rootPasswordHash, ownerPasswordHash] = await Promise.all([
    bcrypt.hash(ROOT_PASSWORD, 12),
    bcrypt.hash(OWNER_PASSWORD, 12),
  ]);

  const root = await prisma.rootUser.create({
    data: {
      name: 'Root Admin',
      email: ROOT_EMAIL,
      passwordHash: rootPasswordHash,
    },
  });

  const client = await prisma.clientAccount.create({
    data: {
      publicIdentifier: 'client:1000001',
      legalName: 'GitHub Demo Workspace',
      document: '00000000000191',
      users: {
        create: {
          name: 'Demo Owner',
          email: OWNER_EMAIL,
          passwordHash: ownerPasswordHash,
          role: 'OWNER',
          mustChangePassword: false,
          isActive: true,
        },
      },
      auditLogs: {
        create: {
          actorRootUserId: root.id,
          action: 'CLIENT_CREATED',
          details: 'Seeded GitHub Demo Workspace',
        },
      },
    },
    include: {
      users: true,
    },
  });

  const owner = client.users[0];
  const now = Date.now();

  const healthMonitor = await prisma.monitor.create({
    data: {
      clientAccountId: client.id,
      createdByUserId: owner.id,
      name: 'API Monitor Health',
      url: 'http://localhost:3000/health',
      expectedStatusCode: 200,
      intervalMinutes: 5,
      timeoutSeconds: 10,
      isActive: true,
      nextCheckAt: new Date(now + 5 * 60 * 1000),
      checks: {
        create: [
          {
            status: 'UP',
            httpStatusCode: 200,
            latencyMs: 12,
            checkedAt: new Date(now - 18 * 60 * 1000),
          },
          {
            status: 'UP',
            httpStatusCode: 200,
            latencyMs: 9,
            checkedAt: new Date(now - 12 * 60 * 1000),
          },
          {
            status: 'UP',
            httpStatusCode: 200,
            latencyMs: 11,
            checkedAt: new Date(now - 6 * 60 * 1000),
          },
        ],
      },
    },
  });

  const externalMonitor = await prisma.monitor.create({
    data: {
      clientAccountId: client.id,
      createdByUserId: owner.id,
      name: 'Public Landing Page',
      url: 'https://example.com',
      expectedStatusCode: 200,
      intervalMinutes: 15,
      timeoutSeconds: 10,
      isActive: false,
      nextCheckAt: null,
      checks: {
        create: [
          {
            status: 'DOWN',
            httpStatusCode: 503,
            latencyMs: 830,
            checkedAt: new Date(now - 30 * 60 * 1000),
          },
          {
            status: 'DOWN',
            httpStatusCode: 503,
            latencyMs: 910,
            checkedAt: new Date(now - 24 * 60 * 1000),
          },
        ],
      },
    },
  });

  await prisma.alertEvent.create({
    data: {
      clientAccountId: client.id,
      userId: owner.id,
      monitorId: externalMonitor.id,
      message: `${externalMonitor.name} failed two consecutive checks.`,
      createdAt: new Date(now - 23 * 60 * 1000),
    },
  });

  await prisma.supportTicket.create({
    data: {
      clientAccountId: client.id,
      openedByUserId: owner.id,
      subject: 'Demo access review',
      message: 'This sample ticket demonstrates the Root support workflow.',
      status: 'OPEN',
    },
  });

  console.log('Seed completed.');
  console.log('');
  console.log('Root login');
  console.log(`  Email: ${ROOT_EMAIL}`);
  console.log(`  Password: ${ROOT_PASSWORD}`);
  console.log('');
  console.log('Demo client login');
  console.log(`  Email: ${OWNER_EMAIL}`);
  console.log(`  Password: ${OWNER_PASSWORD}`);
  console.log(`  Client: ${client.publicIdentifier}`);
  console.log(`  Sample monitors: ${healthMonitor.name}, ${externalMonitor.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
