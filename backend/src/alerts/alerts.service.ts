import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AlertsService {
  constructor(private readonly prisma: PrismaService) {}

  list(clientAccountId: string) {
    return this.prisma.alertEvent.findMany({
      where: { clientAccountId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        monitor: {
          select: { id: true, name: true, url: true },
        },
      },
    });
  }
}
