import { BadRequestException, ConflictException, Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuditAction, ClientAccountStatus, SupportTicketStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { RootJwtPayload } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { BlockClientDto } from './dto/block-client.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { RootLoginDto } from './dto/root-login.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';

@Injectable()
export class RootService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const rootCount = await this.prisma.rootUser.count();
    if (rootCount > 0) {
      return;
    }

    const email = this.config.get<string>('ROOT_EMAIL') ?? 'root@apimonitor.local';
    const password = this.config.get<string>('ROOT_PASSWORD') ?? 'RootTest123!';
    const passwordHash = await bcrypt.hash(password, 12);

    await this.prisma.rootUser.create({
      data: {
        email: email.toLowerCase(),
        name: 'Root',
        passwordHash,
      },
    });
  }

  async login(dto: RootLoginDto) {
    const root = await this.prisma.rootUser.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!root || !(await bcrypt.compare(dto.password, root.passwordHash))) {
      throw new UnauthorizedException('Invalid root credentials');
    }

    const payload: RootJwtPayload = {
      sub: root.id,
      email: root.email,
      type: 'root',
    };

    return {
      root: { id: root.id, name: root.name, email: root.email },
      accessToken: await this.jwtService.signAsync(payload),
    };
  }

  listClients() {
    return this.prisma.clientAccount.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        users: {
          where: { role: UserRole.OWNER },
          select: { id: true, name: true, email: true, isActive: true },
          take: 1,
        },
        _count: { select: { users: true, monitors: true, supportTickets: true } },
      },
    });
  }

  async createClient(rootUserId: string, dto: CreateClientDto) {
    const ownerEmail = dto.ownerEmail.toLowerCase().trim();
    if (ownerEmail !== dto.repeatOwnerEmail.toLowerCase().trim()) {
      throw new BadRequestException('Owner email and repeated email must match');
    }

    const existingUser = await this.prisma.user.findUnique({ where: { email: ownerEmail } });
    if (existingUser) {
      throw new ConflictException('Owner email is already registered');
    }

    const publicIdentifier = await this.generateClientIdentifier();
    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const document = dto.document.replace(/\D/g, '');

    const client = await this.prisma.clientAccount.create({
      data: {
        publicIdentifier,
        legalName: dto.legalName.trim(),
        document,
        users: {
          create: {
            name: ownerEmail.split('@')[0],
            email: ownerEmail,
            passwordHash,
            role: UserRole.OWNER,
            mustChangePassword: true,
          },
        },
        auditLogs: {
          create: {
            actorRootUserId: rootUserId,
            action: AuditAction.CLIENT_CREATED,
            details: `Created ${dto.legalName.trim()} with Owner ${ownerEmail}`,
          },
        },
      },
      include: {
        users: {
          where: { role: UserRole.OWNER },
          select: { id: true, name: true, email: true, role: true },
          take: 1,
        },
      },
    });

    return { client, temporaryPassword };
  }

  async blockClient(rootUserId: string, id: string, dto: BlockClientDto) {
    const client = await this.prisma.clientAccount.update({
      where: { id },
      data: {
        status: ClientAccountStatus.BLOCKED,
        blockedReason: dto.reason.trim(),
        blockedAt: new Date(),
        auditLogs: {
          create: {
            actorRootUserId: rootUserId,
            action: AuditAction.CLIENT_BLOCKED,
            details: dto.reason.trim(),
          },
        },
      },
    });

    return client;
  }

  async unblockClient(rootUserId: string, id: string) {
    const client = await this.prisma.clientAccount.update({
      where: { id },
      data: {
        status: ClientAccountStatus.ACTIVE,
        blockedReason: null,
        blockedAt: null,
        auditLogs: {
          create: {
            actorRootUserId: rootUserId,
            action: AuditAction.CLIENT_UNBLOCKED,
            details: 'Client access restored',
          },
        },
      },
    });

    return client;
  }

  listSupportTickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        clientAccount: { select: { id: true, publicIdentifier: true, legalName: true, status: true } },
        openedBy: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  updateSupportTicket(id: string, dto: UpdateTicketStatusDto) {
    return this.prisma.supportTicket.update({
      where: { id },
      data: { status: dto.status ?? SupportTicketStatus.OPEN },
      include: {
        clientAccount: { select: { publicIdentifier: true, legalName: true } },
        openedBy: { select: { name: true, email: true, role: true } },
      },
    });
  }

  private async generateClientIdentifier() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const identifier = `client:${Math.floor(1000000 + Math.random() * 9000000)}`;
      const existing = await this.prisma.clientAccount.findUnique({
        where: { publicIdentifier: identifier },
      });

      if (!existing) {
        return identifier;
      }
    }

    throw new ConflictException('Could not generate a unique client identifier');
  }

  private generateTemporaryPassword() {
    return `Temp${Math.random().toString(36).slice(2, 8)}!${Math.floor(100 + Math.random() * 900)}`;
  }
}
