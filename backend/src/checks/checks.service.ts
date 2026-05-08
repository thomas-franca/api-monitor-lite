import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Monitor } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  classifyCheckResult,
  shouldCreateAlertFromRecentChecks,
} from './check-rules';

@Injectable()
export class ChecksService {
  private readonly logger = new Logger(ChecksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listForMonitor(clientAccountId: string, monitorId: string) {
    await this.getClientMonitor(clientAccountId, monitorId);

    return this.prisma.checkResult.findMany({
      where: { monitorId },
      orderBy: { checkedAt: 'desc' },
      take: 100,
    });
  }

  async runManualCheck(clientAccountId: string, monitorId: string) {
    const monitor = await this.getClientMonitor(clientAccountId, monitorId);
    return this.runCheck(monitor);
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async runDueChecks() {
    const dueMonitors = await this.prisma.monitor.findMany({
      where: {
        isActive: true,
        OR: [{ nextCheckAt: null }, { nextCheckAt: { lte: new Date() } }],
      },
      take: 25,
      orderBy: { nextCheckAt: 'asc' },
    });

    for (const monitor of dueMonitors) {
      try {
        await this.runCheck(monitor);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(`Scheduled check failed for ${monitor.id}: ${message}`);
      }
    }
  }

  async runCheck(monitor: Monitor) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      monitor.timeoutSeconds * 1000,
    );

    let httpStatusCode: number | null = null;
    let latencyMs: number | null = null;
    let errorMessage: string | null = null;

    try {
      const response = await fetch(monitor.url, {
        method: 'GET',
        signal: controller.signal,
      });
      httpStatusCode = response.status;
      latencyMs = Date.now() - startedAt;
    } catch (error: unknown) {
      latencyMs = Date.now() - startedAt;
      errorMessage =
        error instanceof Error ? error.message : 'Request failed unexpectedly';
    } finally {
      clearTimeout(timeout);
    }

    const status = classifyCheckResult({
      expectedStatusCode: monitor.expectedStatusCode,
      httpStatusCode,
      latencyMs,
      errorMessage,
    });

    const check = await this.prisma.checkResult.create({
      data: {
        monitorId: monitor.id,
        status,
        httpStatusCode,
        latencyMs,
        errorMessage,
      },
    });

    await this.prisma.monitor.update({
      where: { id: monitor.id },
      data: {
        nextCheckAt: new Date(
          Date.now() + monitor.intervalMinutes * 60 * 1000,
        ),
      },
    });

    await this.createAlertIfNeeded(monitor);

    return check;
  }

  private async getClientMonitor(clientAccountId: string, monitorId: string) {
    const monitor = await this.prisma.monitor.findFirst({
      where: { id: monitorId, clientAccountId },
    });

    if (!monitor) {
      throw new NotFoundException('Monitor not found');
    }

    return monitor;
  }

  private async createAlertIfNeeded(monitor: Monitor) {
    const recentChecks = await this.prisma.checkResult.findMany({
      where: { monitorId: monitor.id },
      orderBy: { checkedAt: 'desc' },
      take: 2,
    });

    if (!shouldCreateAlertFromRecentChecks(recentChecks)) {
      return;
    }

    const existingAlert = await this.prisma.alertEvent.findFirst({
      where: {
        monitorId: monitor.id,
        createdAt: { gte: recentChecks[1].checkedAt },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingAlert) {
      return;
    }

    await this.prisma.alertEvent.create({
      data: {
        userId: monitor.createdByUserId,
        clientAccountId: monitor.clientAccountId,
        monitorId: monitor.id,
        message: `${monitor.name} failed two consecutive checks.`,
      },
    });
  }
}
