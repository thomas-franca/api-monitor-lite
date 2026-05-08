import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';

@Injectable()
export class MonitorsService {
  constructor(private readonly prisma: PrismaService) {}

  list(clientAccountId: string) {
    return this.prisma.monitor.findMany({
      where: { clientAccountId },
      orderBy: { createdAt: 'desc' },
      include: {
        checks: {
          orderBy: { checkedAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async findOne(clientAccountId: string, id: string) {
    const monitor = await this.prisma.monitor.findFirst({
      where: { id, clientAccountId },
    });

    if (!monitor) {
      throw new NotFoundException('Monitor not found');
    }

    return monitor;
  }

  create(user: AuthUser, dto: CreateMonitorDto) {
    return this.prisma.monitor.create({
      data: {
        clientAccountId: user.clientAccountId,
        createdByUserId: user.id,
        name: dto.name,
        url: dto.url,
        expectedStatusCode: dto.expectedStatusCode ?? 200,
        intervalMinutes: dto.intervalMinutes ?? 5,
        timeoutSeconds: dto.timeoutSeconds ?? 10,
        isActive: dto.isActive ?? true,
        nextCheckAt: new Date(),
      },
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateMonitorDto) {
    if (user.role === UserRole.DEVELOPER) {
      const changedFields = Object.entries(dto).filter(([, value]) => value !== undefined);
      const canOnlyToggleSchedule =
        changedFields.length > 0 &&
        changedFields.every(([key]) => key === 'isActive');

      if (!canOnlyToggleSchedule) {
        throw new ForbiddenException('Developers can only pause or resume monitors');
      }
    }

    await this.findOne(user.clientAccountId, id);

    return this.prisma.monitor.update({
      where: { id },
      data: {
        ...dto,
        nextCheckAt:
          dto.isActive === true || dto.intervalMinutes
            ? new Date()
            : undefined,
      },
    });
  }

  async delete(clientAccountId: string, id: string) {
    await this.findOne(clientAccountId, id);
    await this.prisma.monitor.delete({ where: { id } });
    return { deleted: true };
  }
}
