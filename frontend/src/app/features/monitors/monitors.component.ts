import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, finalize, switchMap, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Monitor } from '../../core/services/api.types';
import { AuthService } from '../../core/services/auth.service';
import { MonitorService } from '../../core/services/monitor.service';
import { httpUrlValidator } from './monitor-form.validators';

const ACTION_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-monitors',
  standalone: true,
  imports: [
    AsyncPipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './monitors.component.html',
  styleUrl: './monitors.component.scss',
})
export class MonitorsComponent implements OnInit {
  private readonly refreshSubject = new BehaviorSubject<void>(undefined);
  monitors$ = this.refreshSubject.pipe(
    switchMap(() => this.monitorService.listMonitors()),
  );

  isSaving = false;
  submitError = '';
  readonly columns = ['name', 'url', 'status', 'interval', 'actions'];

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    url: ['', [Validators.required, httpUrlValidator]],
    expectedStatusCode: [200, [Validators.required, Validators.min(100), Validators.max(599)]],
    intervalMinutes: [5, [Validators.required, Validators.min(1), Validators.max(1440)]],
    timeoutSeconds: [10, [Validators.required, Validators.min(1), Validators.max(60)]],
    isActive: [true],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly monitorService: MonitorService,
    private readonly authService: AuthService,
  ) {}

  get canDeleteMonitors() {
    return this.authService.hasAnyRole(['OWNER', 'ADMINISTRATOR']);
  }

  ngOnInit() {
    this.refresh();
  }

  createMonitor() {
    if (this.form.invalid || this.isSaving) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.submitError = '';
    const rawValue = this.form.getRawValue();
    this.monitorService.createMonitor({
      ...rawValue,
      name: rawValue.name.trim(),
      url: rawValue.url.trim(),
    }).pipe(
      timeout(ACTION_TIMEOUT_MS),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: () => {
        this.form.reset({
          name: '',
          url: '',
          expectedStatusCode: 200,
          intervalMinutes: 5,
          timeoutSeconds: 10,
          isActive: true,
        });
        this.refresh();
      },
      error: (error: unknown) => {
        this.submitError = this.getErrorMessage(error);
      },
    });
  }

  runCheck(monitor: Monitor) {
    this.monitorService.runCheck(monitor.id).subscribe(() => this.refresh());
  }

  toggleActive(monitor: Monitor) {
    this.monitorService
      .updateMonitor(monitor.id, { isActive: !monitor.isActive })
      .subscribe(() => this.refresh());
  }

  deleteMonitor(monitor: Monitor) {
    this.monitorService.deleteMonitor(monitor.id).subscribe(() => this.refresh());
  }

  private refresh() {
    this.refreshSubject.next();
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const responseMessage = error.error?.message;
      if (Array.isArray(responseMessage)) {
        return responseMessage.join(' ');
      }

      if (typeof responseMessage === 'string') {
        return responseMessage;
      }
    }

    return 'Could not save this monitor. Check the fields and try again.';
  }
}
