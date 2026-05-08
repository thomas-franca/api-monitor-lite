import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AccountService } from '../../core/services/account.service';
import { SupportTicket } from '../../core/services/api.types';
import { AuthService } from '../../core/services/auth.service';

const SUPPORT_TICKET_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-blocked',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './blocked.component.html',
})
export class BlockedComponent {
  showSupportForm = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  openedTicket: SupportTicket | null = null;

  readonly form = this.fb.nonNullable.group({
    subject: ['Access blocked', [Validators.required, Validators.minLength(4)]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly accountService: AccountService,
  ) {}

  get user() {
    return this.authService.currentUser;
  }

  get reason() {
    return this.user?.clientAccount.blockedReason ?? 'No reason provided';
  }

  get canContactSupport() {
    return this.authService.hasAnyRole(['OWNER', 'ADMINISTRATOR']);
  }

  submitTicket() {
    if (this.form.invalid || this.isSaving) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.openedTicket = null;

    this.accountService.createSupportTicket(this.form.getRawValue()).pipe(
      timeout(SUPPORT_TICKET_TIMEOUT_MS),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: (ticket) => {
        this.openedTicket = ticket;
        this.successMessage = 'Ticket opened.';
        this.showSupportForm = false;
        this.form.reset({
          subject: 'Access blocked',
          message: '',
        });
      },
      error: (error: unknown) => {
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' ') : message ?? 'Could not open ticket.';
    }

    return 'Could not open ticket. Try again in a moment.';
  }
}
