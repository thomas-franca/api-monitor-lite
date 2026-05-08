import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAccountUserDto } from './dto/create-account-user.dto';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  getAccount(user: AuthUser) {
    return this.prisma.clientAccount.findUniqueOrThrow({
      where: { id: user.clientAccountId },
      select: {
        id: true,
        publicIdentifier: true,
        legalName: true,
        document: true,
        status: true,
        blockedReason: true,
        blockedAt: true,
        createdAt: true,
      },
    });
  }

  listUsers(user: AuthUser) {
    return this.prisma.user.findMany({
      where: { clientAccountId: user.clientAccountId },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      select: this.userListSelect(),
    });
  }

  async createUser(actor: AuthUser, dto: CreateAccountUserDto) {
    this.assertCanManageUsers(actor);

    const email = dto.email.toLowerCase().trim();
    if (email !== dto.repeatEmail.toLowerCase().trim()) {
      throw new BadRequestException('Owner email and repeated email must match');
    }

    if (dto.role === UserRole.OWNER) {
      throw new ForbiddenException('Only Root can create account owners');
    }

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const created = await this.prisma.user.create({
      data: {
        clientAccountId: actor.clientAccountId,
        invitedById: actor.id,
        name: dto.name.trim(),
        email,
        role: dto.role,
        passwordHash,
        mustChangePassword: true,
      },
      select: this.userListSelect(),
    });

    await this.audit(actor, AuditAction.USER_CREATED, `Created ${created.email} as ${created.role}`);

    return { user: created, temporaryPassword };
  }

  async updateUserRole(actor: AuthUser, userId: string, dto: UpdateUserRoleDto) {
    this.assertCanManageUsers(actor);

    if (dto.role === UserRole.OWNER) {
      throw new ForbiddenException('Only Root can assign Owner role');
    }

    const target = await this.getAccountUser(actor.clientAccountId, userId);
    this.assertCanChangeTarget(actor, target.role);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role },
      select: this.userListSelect(),
    });

    await this.audit(actor, AuditAction.USER_ROLE_CHANGED, `Changed ${updated.email} to ${updated.role}`);
    return updated;
  }

  async disableUser(actor: AuthUser, userId: string) {
    this.assertCanManageUsers(actor);

    if (actor.id === userId) {
      throw new ForbiddenException('You cannot disable your own access');
    }

    const target = await this.getAccountUser(actor.clientAccountId, userId);
    this.assertCanChangeTarget(actor, target.role);

    if (target.role === UserRole.OWNER) {
      const ownerCount = await this.prisma.user.count({
        where: {
          clientAccountId: actor.clientAccountId,
          role: UserRole.OWNER,
          isActive: true,
        },
      });

      if (ownerCount <= 1) {
        throw new ForbiddenException('The last Owner cannot be disabled');
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: this.userListSelect(),
    });

    await this.audit(actor, AuditAction.USER_DISABLED, `Disabled ${updated.email}`);
    return updated;
  }

  async createSupportTicket(actor: AuthUser, dto: CreateSupportTicketDto) {
    if (actor.role !== UserRole.OWNER && actor.role !== UserRole.ADMINISTRATOR) {
      throw new ForbiddenException('Only Owner or Administrator can contact support');
    }

    return this.prisma.supportTicket.create({
      data: {
        clientAccountId: actor.clientAccountId,
        openedByUserId: actor.id,
        subject: dto.subject.trim(),
        message: dto.message.trim(),
      },
      include: {
        openedBy: { select: { id: true, name: true, email: true, role: true } },
        clientAccount: { select: { publicIdentifier: true, legalName: true } },
      },
    });
  }

  private assertCanManageUsers(user: AuthUser) {
    if (user.role !== UserRole.OWNER && user.role !== UserRole.ADMINISTRATOR) {
      throw new ForbiddenException('Developers cannot manage users');
    }
  }

  private assertCanChangeTarget(actor: AuthUser, targetRole: UserRole) {
    if (actor.role === UserRole.ADMINISTRATOR && targetRole === UserRole.OWNER) {
      throw new ForbiddenException('Administrators cannot change Owner access');
    }
  }

  private async getAccountUser(clientAccountId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, clientAccountId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  private userListSelect() {
    return {
      id: true,
      name: true,
      email: true,
      role: true,
      mustChangePassword: true,
      isActive: true,
      createdAt: true,
    } as const;
  }

  private generateTemporaryPassword() {
    return `Temp${Math.random().toString(36).slice(2, 8)}!${Math.floor(100 + Math.random() * 900)}`;
  }

  private audit(actor: AuthUser, action: AuditAction, details: string) {
    return this.prisma.auditLog.create({
      data: {
        clientAccountId: actor.clientAccountId,
        actorUserId: actor.id,
        action,
        details,
      },
    });
  }
}
