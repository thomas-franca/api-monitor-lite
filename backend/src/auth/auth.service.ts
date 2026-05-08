import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const publicIdentifier = await this.generateClientIdentifier();
    const account = await this.prisma.clientAccount.create({
      data: {
        publicIdentifier,
        legalName: `${dto.name} Workspace`,
        document: `self-registered-${Date.now()}`,
      },
    });
    const user = await this.prisma.user.create({
      data: {
        clientAccountId: account.id,
        name: dto.name,
        email: dto.email.toLowerCase(),
        passwordHash,
        role: UserRole.OWNER,
      },
      select: this.userSelect(),
    });

    return {
      user,
      accessToken: await this.signToken(user.id, user.email, user.clientAccount.id, user.role),
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { clientAccount: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      user: this.serializeUser(user),
      accessToken: await this.signToken(user.id, user.email, user.clientAccountId, user.role),
    };
  }

  async me(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: this.userSelect(),
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { clientAccount: true },
    });
    const isValidPassword = await bcrypt.compare(dto.currentPassword, user.passwordHash);

    if (!isValidPassword) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (await bcrypt.compare(dto.newPassword, user.passwordHash)) {
      throw new ForbiddenException('New password must be different from the current password');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
      select: this.userSelect(),
    });

    return {
      user: updated,
      accessToken: await this.signToken(updated.id, updated.email, updated.clientAccount.id, updated.role),
    };
  }

  private signToken(
    userId: string,
    email: string,
    clientAccountId: string,
    role: UserRole,
  ): Promise<string> {
    const payload: JwtPayload = { sub: userId, email, clientAccountId, role, type: 'user' };
    return this.jwtService.signAsync(payload);
  }

  private serializeUser(user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    mustChangePassword: boolean;
    isActive: boolean;
    createdAt: Date;
    clientAccount: {
      id: string;
      publicIdentifier: string;
      legalName: string;
      document: string;
      status: string;
      blockedReason: string | null;
    };
  }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      isActive: user.isActive,
      createdAt: user.createdAt,
      clientAccount: user.clientAccount,
    };
  }

  private userSelect() {
    return {
      id: true,
      name: true,
      email: true,
      role: true,
      mustChangePassword: true,
      isActive: true,
      createdAt: true,
      clientAccount: {
        select: {
          id: true,
          publicIdentifier: true,
          legalName: true,
          document: true,
          status: true,
          blockedReason: true,
        },
      },
    } as const;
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
}
