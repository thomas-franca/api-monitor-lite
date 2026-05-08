import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RootService } from '../../core/services/root.service';

const ROOT_AUTH_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-root-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="auth-shell">
      <div class="auth-copy">
        <span class="eyebrow">Root panel</span>
        <h1>Client account operations.</h1>
        <p>Manage customer bases, access blocks and support tickets from a separated admin surface.</p>
      </div>
      <mat-card class="panel-strong">
        <mat-card-header>
          <mat-card-title>Root login</mat-card-title>
          <mat-card-subtitle>Use the project owner credentials.</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email">
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password">
            </mat-form-field>
            @if (errorMessage) {
              <p class="error-panel">{{ errorMessage }}</p>
            }
            <button mat-flat-button color="primary" class="full-width" [disabled]="form.invalid || isLoading">
              {{ isLoading ? 'Please wait...' : 'Enter Root panel' }}
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styleUrl: '../auth/auth.component.scss',
})
export class RootLoginComponent {
  isLoading = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly rootService: RootService,
    private readonly router: Router,
  ) {}

  submit() {
    if (this.form.invalid || this.isLoading) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    const { email, password } = this.form.getRawValue();

    this.rootService.login(email, password).pipe(
      timeout(ROOT_AUTH_TIMEOUT_MS),
      finalize(() => {
        this.isLoading = false;
      }),
    ).subscribe({
      next: () => void this.router.navigateByUrl('/root/clients'),
      error: (error: unknown) => {
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' ') : message ?? 'Invalid root credentials.';
    }

    return 'Invalid root credentials.';
  }
}
