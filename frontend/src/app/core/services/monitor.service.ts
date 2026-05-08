import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AlertEvent,
  CheckResult,
  CreateMonitorPayload,
  DashboardSummary,
  Monitor,
} from './api.types';

@Injectable({ providedIn: 'root' })
export class MonitorService {
  private readonly monitorCache = new Map<string, Monitor>();
  private readonly checksCache = new Map<string, CheckResult[]>();

  constructor(private readonly http: HttpClient) {}

  dashboard() {
    return this.http.get<DashboardSummary>(
      `${environment.apiUrl}/dashboard/summary`,
    );
  }

  listMonitors() {
    return this.http
      .get<Monitor[]>(`${environment.apiUrl}/monitors`)
      .pipe(tap((monitors) => this.cacheMonitors(monitors)));
  }

  getMonitor(id: string) {
    return this.http
      .get<Monitor>(`${environment.apiUrl}/monitors/${id}`)
      .pipe(tap((monitor) => this.monitorCache.set(id, monitor)));
  }

  createMonitor(payload: CreateMonitorPayload) {
    return this.http
      .post<Monitor>(`${environment.apiUrl}/monitors`, payload)
      .pipe(tap((monitor) => this.monitorCache.set(monitor.id, monitor)));
  }

  updateMonitor(id: string, payload: Partial<CreateMonitorPayload>) {
    return this.http.patch<Monitor>(
      `${environment.apiUrl}/monitors/${id}`,
      payload,
    ).pipe(tap((monitor) => this.monitorCache.set(id, monitor)));
  }

  deleteMonitor(id: string) {
    return this.http.delete<{ deleted: boolean }>(
      `${environment.apiUrl}/monitors/${id}`,
    ).pipe(
      tap(() => {
        this.monitorCache.delete(id);
        this.checksCache.delete(id);
      }),
    );
  }

  runCheck(id: string) {
    return this.http.post<CheckResult>(
      `${environment.apiUrl}/monitors/${id}/run-check`,
      {},
    ).pipe(
      tap(() => {
        this.checksCache.delete(id);
      }),
    );
  }

  listChecks(id: string) {
    return this.http
      .get<CheckResult[]>(`${environment.apiUrl}/monitors/${id}/checks`)
      .pipe(tap((checks) => this.checksCache.set(id, checks)));
  }

  listAlerts() {
    return this.http.get<AlertEvent[]>(`${environment.apiUrl}/alerts`);
  }

  getCachedMonitor(id: string) {
    return this.monitorCache.get(id) ?? null;
  }

  getCachedChecks(id: string) {
    return this.checksCache.get(id) ?? [];
  }

  private cacheMonitors(monitors: Monitor[]) {
    for (const monitor of monitors) {
      this.monitorCache.set(monitor.id, monitor);
    }
  }
}
