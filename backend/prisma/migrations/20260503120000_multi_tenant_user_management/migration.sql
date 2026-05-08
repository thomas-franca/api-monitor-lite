CREATE TYPE "UserRole" AS ENUM ('OWNER', 'ADMINISTRATOR', 'DEVELOPER');
CREATE TYPE "ClientAccountStatus" AS ENUM ('ACTIVE', 'BLOCKED');
CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');
CREATE TYPE "AuditAction" AS ENUM ('CLIENT_CREATED', 'CLIENT_BLOCKED', 'CLIENT_UNBLOCKED', 'USER_CREATED', 'USER_ROLE_CHANGED', 'USER_DISABLED');

CREATE TABLE "ClientAccount" (
  "id" TEXT NOT NULL,
  "publicIdentifier" TEXT NOT NULL,
  "legalName" TEXT NOT NULL,
  "document" TEXT NOT NULL,
  "status" "ClientAccountStatus" NOT NULL DEFAULT 'ACTIVE',
  "blockedReason" TEXT,
  "blockedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClientAccount_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RootUser" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RootUser_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupportTicket" (
  "id" TEXT NOT NULL,
  "clientAccountId" TEXT NOT NULL,
  "openedByUserId" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "clientAccountId" TEXT,
  "actorUserId" TEXT,
  "actorRootUserId" TEXT,
  "action" "AuditAction" NOT NULL,
  "details" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "User"
  ADD COLUMN "clientAccountId" TEXT,
  ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'OWNER',
  ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "invitedById" TEXT;

DO $$
DECLARE
  user_record RECORD;
  client_id TEXT;
  identifier TEXT;
  sequence_number INTEGER := 1000000;
BEGIN
  FOR user_record IN SELECT "id", "name" FROM "User" ORDER BY "createdAt" ASC LOOP
    sequence_number := sequence_number + 1;
    client_id := 'client_' || user_record."id";
    identifier := 'client:' || sequence_number::TEXT;

    INSERT INTO "ClientAccount" ("id", "publicIdentifier", "legalName", "document", "updatedAt")
    VALUES (client_id, identifier, user_record."name" || ' Workspace', 'migration-' || user_record."id", CURRENT_TIMESTAMP);

    UPDATE "User"
    SET "clientAccountId" = client_id,
        "role" = 'OWNER',
        "mustChangePassword" = false,
        "isActive" = true
    WHERE "id" = user_record."id";
  END LOOP;
END $$;

ALTER TABLE "User" ALTER COLUMN "clientAccountId" SET NOT NULL;

ALTER TABLE "Monitor"
  ADD COLUMN "clientAccountId" TEXT,
  ADD COLUMN "createdByUserId" TEXT;

UPDATE "Monitor"
SET "clientAccountId" = "User"."clientAccountId",
    "createdByUserId" = "Monitor"."userId"
FROM "User"
WHERE "Monitor"."userId" = "User"."id";

ALTER TABLE "Monitor" ALTER COLUMN "clientAccountId" SET NOT NULL;

ALTER TABLE "AlertEvent"
  ADD COLUMN "clientAccountId" TEXT;

UPDATE "AlertEvent"
SET "clientAccountId" = "User"."clientAccountId"
FROM "User"
WHERE "AlertEvent"."userId" = "User"."id";

ALTER TABLE "AlertEvent" ALTER COLUMN "clientAccountId" SET NOT NULL;

DROP INDEX IF EXISTS "Monitor_userId_idx";
DROP INDEX IF EXISTS "AlertEvent_userId_createdAt_idx";

ALTER TABLE "Monitor" DROP CONSTRAINT IF EXISTS "Monitor_userId_fkey";
ALTER TABLE "AlertEvent" DROP CONSTRAINT IF EXISTS "AlertEvent_userId_fkey";

ALTER TABLE "Monitor" DROP COLUMN "userId";
ALTER TABLE "AlertEvent" ALTER COLUMN "userId" DROP NOT NULL;

CREATE UNIQUE INDEX "ClientAccount_publicIdentifier_key" ON "ClientAccount"("publicIdentifier");
CREATE INDEX "ClientAccount_status_idx" ON "ClientAccount"("status");
CREATE UNIQUE INDEX "RootUser_email_key" ON "RootUser"("email");
CREATE INDEX "User_clientAccountId_role_idx" ON "User"("clientAccountId", "role");
CREATE INDEX "User_clientAccountId_isActive_idx" ON "User"("clientAccountId", "isActive");
CREATE INDEX "Monitor_clientAccountId_idx" ON "Monitor"("clientAccountId");
CREATE INDEX "AlertEvent_clientAccountId_createdAt_idx" ON "AlertEvent"("clientAccountId", "createdAt");
CREATE INDEX "SupportTicket_clientAccountId_status_idx" ON "SupportTicket"("clientAccountId", "status");
CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");
CREATE INDEX "AuditLog_clientAccountId_createdAt_idx" ON "AuditLog"("clientAccountId", "createdAt");
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

ALTER TABLE "User" ADD CONSTRAINT "User_clientAccountId_fkey" FOREIGN KEY ("clientAccountId") REFERENCES "ClientAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Monitor" ADD CONSTRAINT "Monitor_clientAccountId_fkey" FOREIGN KEY ("clientAccountId") REFERENCES "ClientAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Monitor" ADD CONSTRAINT "Monitor_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AlertEvent" ADD CONSTRAINT "AlertEvent_clientAccountId_fkey" FOREIGN KEY ("clientAccountId") REFERENCES "ClientAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AlertEvent" ADD CONSTRAINT "AlertEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_clientAccountId_fkey" FOREIGN KEY ("clientAccountId") REFERENCES "ClientAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_openedByUserId_fkey" FOREIGN KEY ("openedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_clientAccountId_fkey" FOREIGN KEY ("clientAccountId") REFERENCES "ClientAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
