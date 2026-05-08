import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { firstValueFrom } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CheckResult, Monitor } from '../../core/services/api.types';
import { MonitorService } from '../../core/services/monitor.service';

const REQUEST_TIMEOUT_MS = 15000;
const RUN_CHECK_COOLDOWN_SECONDS = 10;

@Component({
  selector: 'app-monitor-detail',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    BaseChartDirective,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './monitor-detail.component.html',
  styleUrl: './monitor-detail.component.scss',
})
export class MonitorDetailComponent implements OnInit, OnDestroy {
  monitor: Monitor | null = null;
  checks: CheckResult[] = [];
  isLoadingMonitor = true;
  isLoadingChecks = true;
  isRefreshingData = false;
  isRunningCheck = false;
  cooldownSeconds = 0;
  loadError = '';
  readonly columns = ['status', 'httpStatusCode', 'latencyMs', 'checkedAt', 'errorMessage'];
  chartData: ChartConfiguration<'line'>['data'] = this.toChartData([]);
  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { beginAtZero: true },
    },
  };

  private monitorId = '';
  private loadSequence = 0;
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly monitorService: MonitorService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  get isShowingInitialSkeleton() {
    return this.isLoadingMonitor && !this.monitor;
  }

  get isRunCheckDisabled() {
    return this.isLoadingMonitor || this.isRunningCheck || this.cooldownSeconds > 0;
  }

  get runCheckLabel() {
    if (this.isRunningCheck) {
      return 'Running...';
    }

    if (this.cooldownSeconds > 0) {
      return `Run check (${this.cooldownSeconds})`;
    }

    return 'Run check';
  }

  ngOnInit() {
    this.monitorId = this.route.snapshot.paramMap.get('id') ?? '';
    this.hydrateFromCache();
    void this.loadInitialData();
  }

  ngOnDestroy() {
    this.clearCooldown();
  }

  async runCheck() {
    if (!this.monitorId || this.isRunCheckDisabled) {
      return;
    }

    this.loadError = '';
    this.isRunningCheck = true;

    try {
      const check = await firstValueFrom(
        this.monitorService.runCheck(this.monitorId).pipe(timeout(REQUEST_TIMEOUT_MS)),
      );

      this.applyReturnedCheck(check);
      this.startCooldown();
      void this.refreshAfterRunCheck();
    } catch {
      this.loadError = 'Could not finish this check. Try again in a moment.';
    } finally {
      this.isRunningCheck = false;
      this.changeDetector.detectChanges();
    }
  }

  private hydrateFromCache() {
    const cachedMonitor = this.monitorService.getCachedMonitor(this.monitorId);
    const cachedChecks = this.monitorService.getCachedChecks(this.monitorId);

    if (cachedMonitor) {
      this.monitor = cachedMonitor;
      this.isLoadingMonitor = false;
    }

    if (cachedChecks.length) {
      this.applyChecks(cachedChecks);
      this.isLoadingChecks = false;
    }
  }

  private async loadInitialData() {
    const sequence = ++this.loadSequence;

    if (!this.monitor) {
      this.isLoadingMonitor = true;
    }

    if (!this.checks.length) {
      this.isLoadingChecks = true;
    }

    await Promise.allSettled([
      this.loadMonitor(sequence),
      this.loadChecks(sequence),
    ]);
  }

  private async refreshAfterRunCheck() {
    const sequence = ++this.loadSequence;
    this.isRefreshingData = true;

    await Promise.allSettled([
      this.loadMonitor(sequence, { silentError: true }),
      this.loadChecks(sequence, { silentError: true }),
    ]);

    if (sequence === this.loadSequence) {
      this.isRefreshingData = false;
      this.changeDetector.detectChanges();
    }
  }

  private async loadMonitor(
    sequence: number,
    options: { silentError?: boolean } = {},
  ) {
    try {
      const monitor = await firstValueFrom(
        this.monitorService.getMonitor(this.monitorId).pipe(timeout(REQUEST_TIMEOUT_MS)),
      );

      if (sequence !== this.loadSequence) {
        return;
      }

      this.monitor = monitor;
      this.loadError = '';
    } catch {
      if (sequence === this.loadSequence && !options.silentError) {
        this.loadError = 'Could not load this monitor. Return to monitors and try again.';
      }
    } finally {
      if (sequence === this.loadSequence) {
        this.isLoadingMonitor = false;
        this.changeDetector.detectChanges();
      }
    }
  }

  private async loadChecks(
    sequence: number,
    options: { silentError?: boolean } = {},
  ) {
    try {
      const checks = await firstValueFrom(
        this.monitorService.listChecks(this.monitorId).pipe(timeout(REQUEST_TIMEOUT_MS)),
      );

      if (sequence !== this.loadSequence) {
        return;
      }

      this.applyChecks(checks);
      this.loadError = '';
    } catch {
      if (sequence === this.loadSequence && !options.silentError) {
        this.loadError = 'Could not load recent checks. The monitor details may still be available.';
      }
    } finally {
      if (sequence === this.loadSequence) {
        this.isLoadingChecks = false;
        this.changeDetector.detectChanges();
      }
    }
  }

  private applyChecks(checks: CheckResult[]) {
    this.checks = checks;
    this.chartData = this.toChartData(checks);
  }

  private applyReturnedCheck(check: CheckResult) {
    const nextChecks = [check, ...this.checks.filter((item) => item.id !== check.id)].slice(0, 100);
    this.applyChecks(nextChecks);
  }

  private startCooldown() {
    this.clearCooldown();
    this.cooldownSeconds = RUN_CHECK_COOLDOWN_SECONDS;

    this.cooldownTimer = setInterval(() => {
      this.cooldownSeconds = Math.max(0, this.cooldownSeconds - 1);

      if (this.cooldownSeconds === 0) {
        this.clearCooldown();
      }

      this.changeDetector.detectChanges();
    }, 1000);
  }

  private clearCooldown() {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private toChartData(checks: CheckResult[]): ChartConfiguration<'line'>['data'] {
    const ordered = [...checks].reverse();

    return {
      labels: ordered.map((check) => new Date(check.checkedAt).toLocaleTimeString()),
      datasets: [
        {
          data: ordered.map((check) => check.latencyMs ?? 0),
          label: 'Latency ms',
          borderColor: '#0891b2',
          backgroundColor: 'rgba(8, 145, 178, 0.14)',
          tension: 0.25,
          fill: true,
        },
      ],
    };
  }
}
