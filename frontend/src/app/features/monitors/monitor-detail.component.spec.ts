import { of, throwError } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { MonitorDetailComponent } from './monitor-detail.component';
import { CheckResult, Monitor } from '../../core/services/api.types';

describe('MonitorDetailComponent', () => {
  const monitor: Monitor = {
    id: 'monitor-1',
    name: 'Health',
    url: 'http://localhost:3000/health',
    method: 'GET',
    expectedStatusCode: 200,
    intervalMinutes: 5,
    timeoutSeconds: 10,
    isActive: true,
    nextCheckAt: null,
    createdAt: '2026-05-02T00:00:00.000Z',
    updatedAt: '2026-05-02T00:00:00.000Z',
  };

  const checks: CheckResult[] = [
    {
      id: 'check-1',
      monitorId: 'monitor-1',
      status: 'UP',
      httpStatusCode: 200,
      latencyMs: 3,
      errorMessage: null,
      checkedAt: '2026-05-02T00:00:01.000Z',
    },
  ];

  function createComponent(serviceOverrides: Partial<Record<string, unknown>> = {}) {
    const route = {
      snapshot: {
        paramMap: {
          get: () => 'monitor-1',
        },
      },
    } as unknown as ActivatedRoute;

    const service = {
      getCachedMonitor: jasmine.createSpy().and.returnValue(null),
      getCachedChecks: jasmine.createSpy().and.returnValue([]),
      getMonitor: jasmine.createSpy().and.returnValue(of(monitor)),
      listChecks: jasmine.createSpy().and.returnValue(of(checks)),
      runCheck: jasmine.createSpy().and.returnValue(of(checks[0])),
      ...serviceOverrides,
    };
    const changeDetector = {
      detectChanges: jasmine.createSpy(),
    };

    const component = new MonitorDetailComponent(route, service as never, changeDetector as never);
    return { component, service };
  }

  async function flushMicrotasks() {
    await Promise.resolve();
    await Promise.resolve();
  }

  it('loads monitor detail on init and exits initial loading state', async () => {
    const { component } = createComponent();

    component.ngOnInit();
    await flushMicrotasks();

    expect(component.monitor?.id).toBe('monitor-1');
    expect(component.checks.length).toBe(1);
    expect(component.isLoadingMonitor).toBeFalse();
    expect(component.isRefreshingData).toBeFalse();
  });

  it('refreshes data after a successful run check and releases the button state', async () => {
    const returnedCheck: CheckResult = {
      ...checks[0],
      id: 'check-2',
      latencyMs: 7,
      checkedAt: '2026-05-02T00:00:02.000Z',
    };
    const updatedChecks: CheckResult[] = [
      {
        ...returnedCheck,
      },
    ];
    const { component, service } = createComponent({
      runCheck: jasmine.createSpy().and.returnValue(of(returnedCheck)),
      listChecks: jasmine.createSpy().and.returnValue(of(updatedChecks)),
    });

    component.ngOnInit();
    await flushMicrotasks();
    await component.runCheck();
    await flushMicrotasks();

    expect(service.runCheck).toHaveBeenCalledWith('monitor-1');
    expect(component.isRunningCheck).toBeFalse();
    expect(component.isRefreshingData).toBeFalse();
    expect(component.checks[0].id).toBe('check-2');
    expect(component.loadError).toBe('');
  });

  it('keeps the returned check visible when silent refresh fails after run check', async () => {
    const returnedCheck: CheckResult = {
      ...checks[0],
      id: 'check-2',
      latencyMs: 9,
      checkedAt: '2026-05-02T00:00:02.000Z',
    };
    const { component } = createComponent({
      runCheck: jasmine.createSpy().and.returnValue(of(returnedCheck)),
      getMonitor: jasmine.createSpy().and.returnValue(of(monitor)),
      listChecks: jasmine.createSpy().and.returnValues(
        of(checks),
        throwError(() => new Error('refresh failed')),
      ),
    });

    component.ngOnInit();
    await flushMicrotasks();
    await component.runCheck();
    await flushMicrotasks();

    expect(component.isRunningCheck).toBeFalse();
    expect(component.isRefreshingData).toBeFalse();
    expect(component.checks[0].id).toBe('check-2');
  });

  it('releases the running state and shows an error when run check fails', async () => {
    const { component } = createComponent({
      runCheck: jasmine.createSpy().and.returnValue(
        throwError(() => new Error('run check failed')),
      ),
    });

    component.ngOnInit();
    await flushMicrotasks();
    await component.runCheck();

    expect(component.isRunningCheck).toBeFalse();
    expect(component.loadError).toBe(
      'Could not finish this check. Try again in a moment.',
    );
  });
});
