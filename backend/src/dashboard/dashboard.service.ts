import { Injectable } from '@nestjs/common';
import { CheckStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(clientAccountId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [totalMonitors, activeMonitors, checks, recentAlerts, monitors] =
      await Promise.all([
        this.prisma.monitor.count({ where: { clientAccountId } }),
        this.prisma.monitor.count({ where: { clientAccountId, isActive: true } }),
        this.prisma.checkResult.findMany({
          where: {
            checkedAt: { gte: since },
            monitor: { clientAccountId },
          },
        }),
        this.prisma.alertEvent.findMany({
          where: { clientAccountId },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { monitor: { select: { id: true, name: true } } },
        }),
        this.prisma.monitor.findMany({
          where: { clientAccountId },
          orderBy: { createdAt: 'desc' },
          take: 8,
          include: {
            checks: {
              orderBy: { checkedAt: 'desc' },
              take: 1,
            },
          },
        }),
      ]);

    const upChecks = checks.filter((check) => check.status === CheckStatus.UP);
    const latencyValues = checks
      .map((check) => check.latencyMs)
      .filter((value): value is number => typeof value === 'number');

    return {
      totals: {
        totalMonitors,
        activeMonitors,
        checksLast24h: checks.length,
        uptimeLast24h:
          checks.length === 0 ? null : Math.round((upChecks.length / checks.length) * 100),
        averageLatencyMs:
          latencyValues.length === 0
            ? null
            : Math.round(
                latencyValues.reduce((sum, value) => sum + value, 0) /
                  latencyValues.length,
              ),
      },
      recentAlerts,
      monitors,
    };
  }
}
