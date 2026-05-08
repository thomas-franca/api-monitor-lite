import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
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
  selector: 'app-auth',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss',
})
export class AuthComponent {
  mode: 'login' | 'register' = 'login';
  isLoading = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  get title() {
    return this.mode === 'login' ? 'Welcome back' : 'Create account';
  }

  switchMode() {
    this.errorMessage = '';
    this.mode = this.mode === 'login' ? 'register' : 'login';
    const nameControl = this.form.controls.name;

    if (this.mode === 'register') {
      nameControl.addValidators([Validators.required, Validators.minLength(2)]);
    } else {
      nameControl.clearValidators();
      nameControl.setValue('');
    }

    nameControl.updateValueAndValidity();
  }

  submit() {
    if (this.form.invalid || this.isLoading) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    const { name, email, password } = this.form.getRawValue();
    const request =
      this.mode === 'login'
        ? this.authService.login(email, password)
        : this.authService.register(name, email, password);

    request.pipe(
      timeout(AUTH_ACTION_TIMEOUT_MS),
      finalize(() => {
        this.isLoading = false;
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
      const responseMessage = error.error?.message;

      if (Array.isArray(responseMessage)) {
        return responseMessage.join(' ');
      }

      if (typeof responseMessage === 'string') {
        return responseMessage;
      }

      if (error.status === 0) {
        return 'Could not reach the API. Check if the backend is running.';
      }
    }

    return 'Could not complete authentication.';
  }
}
