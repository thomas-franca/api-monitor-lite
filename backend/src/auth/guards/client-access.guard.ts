import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { ClientAccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser } from '../types';

@Injectable()
export class ClientAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;

    if (!user?.clientAccountId) {
      throw new UnauthorizedException('Invalid session');
    }

    const [account, currentUser] = await Promise.all([
      this.prisma.clientAccount.findUnique({
        where: { id: user.clientAccountId },
        select: { status: true, blockedReason: true },
      }),
      this.prisma.user.findUnique({
        where: { id: user.id },
        select: { isActive: true, mustChangePassword: true },
      }),
    ]);

    if (!account || !currentUser?.isActive) {
      throw new UnauthorizedException('User access is disabled');
    }

    if (currentUser.mustChangePassword) {
      throw new UnauthorizedException('Password change required');
    }

    if (account.status === ClientAccountStatus.BLOCKED) {
      throw new HttpException({
        message: 'Client access is blocked',
        reason: account.blockedReason ?? 'No reason provided',
        role: user.role,
      }, HttpStatus.LOCKED);
    }

    return true;
  }
}
