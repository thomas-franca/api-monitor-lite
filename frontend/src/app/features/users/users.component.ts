import { AsyncPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, finalize, switchMap, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { AccountService } from '../../core/services/account.service';
import { AccountUser } from '../../core/services/api.types';
import { AuthService } from '../../core/services/auth.service';

const ACTION_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    AsyncPipe,
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly refreshSubject = new BehaviorSubject<void>(undefined);
  users$ = this.refreshSubject.pipe(switchMap(() => this.accountService.listUsers()));
  isSaving = false;
  submitError = '';
  temporaryPassword = '';
  readonly columns = ['name', 'role', 'status', 'createdAt', 'actions'];
  readonly roles = ['ADMINISTRATOR', 'DEVELOPER'] as const;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    repeatEmail: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER' as 'ADMINISTRATOR' | 'DEVELOPER', [Validators.required]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly accountService: AccountService,
    private readonly authService: AuthService,
  ) {}

  get clientIdentifier() {
    return this.authService.currentUser?.clientAccount.publicIdentifier ?? '';
  }

  get clientName() {
    return this.authService.currentUser?.clientAccount.legalName ?? '';
  }

  ngOnInit() {
    this.refresh();
  }

  createUser() {
    if (this.form.invalid || this.isSaving) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.submitError = '';
    this.temporaryPassword = '';

    this.accountService.createUser(this.form.getRawValue()).pipe(
      timeout(ACTION_TIMEOUT_MS),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: (response) => {
        this.temporaryPassword = response.temporaryPassword;
        this.form.reset({
          name: '',
          email: '',
          repeatEmail: '',
          role: 'DEVELOPER',
        });
        this.refresh();
      },
      error: (error: unknown) => {
        this.submitError = this.getErrorMessage(error);
      },
    });
  }

  setRole(user: AccountUser, role: 'ADMINISTRATOR' | 'DEVELOPER') {
    this.accountService.updateUserRole(user.id, role).subscribe(() => this.refresh());
  }

  disableUser(user: AccountUser) {
    this.accountService.disableUser(user.id).subscribe(() => this.refresh());
  }

  canChange(user: AccountUser) {
    return user.role !== 'OWNER' && user.isActive;
  }

  private refresh() {
    this.refreshSubject.next();
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' ') : message ?? 'Could not save user.';
    }

    return 'Could not save user.';
  }
}
