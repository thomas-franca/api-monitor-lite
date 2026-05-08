import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/services/auth.service';

const AUTH_ACTION_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="auth-shell">
      <div class="auth-copy">
        <span class="eyebrow">Security checkpoint</span>
        <h1>Set your permanent password.</h1>
        <p>Your temporary password worked. Change it now to unlock the workspace.</p>
      </div>

      <mat-card class="panel-strong">
        <mat-card-header>
          <mat-card-title>Change password</mat-card-title>
          <mat-card-subtitle>This is required on first login.</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Current password</mat-label>
              <input matInput type="password" formControlName="currentPassword">
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>New password</mat-label>
              <input matInput type="password" formControlName="newPassword">
            </mat-form-field>
            @if (errorMessage) {
              <p class="error-panel">{{ errorMessage }}</p>
            }
            <button mat-flat-button color="primary" class="full-width" [disabled]="form.invalid || isSaving">
              {{ isSaving ? 'Saving...' : 'Save password' }}
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styleUrl: './auth.component.scss',
})
export class ChangePasswordComponent {
  isSaving = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  submit() {
    if (this.form.invalid || this.isSaving) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    const { currentPassword, newPassword } = this.form.getRawValue();

    this.authService.changePassword(currentPassword, newPassword).pipe(
      timeout(AUTH_ACTION_TIMEOUT_MS),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' ') : message ?? 'Could not change password.';
    }

    return 'Could not change password. Try again in a moment.';
  }
}
