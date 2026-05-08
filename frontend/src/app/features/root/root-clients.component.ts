import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, finalize, switchMap, timeout } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { RootClient } from '../../core/services/api.types';
import { RootService } from '../../core/services/root.service';

const ACTION_TIMEOUT_MS = 15000;

@Component({
  selector: 'app-root-clients',
  standalone: true,
  imports: [
    AsyncPipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
  ],
  templateUrl: './root-clients.component.html',
  styleUrl: './root.component.scss',
})
export class RootClientsComponent implements OnInit {
  private readonly refreshSubject = new BehaviorSubject<void>(undefined);
  clients$ = this.refreshSubject.pipe(switchMap(() => this.rootService.listClients()));
  isSaving = false;
  errorMessage = '';
  temporaryPassword = '';
  readonly columns = ['client', 'owner', 'status', 'counts', 'actions'];

  readonly form = this.fb.nonNullable.group({
    legalName: ['', [Validators.required, Validators.minLength(2)]],
    document: ['', [Validators.required, Validators.minLength(5)]],
    ownerEmail: ['', [Validators.required, Validators.email]],
    repeatOwnerEmail: ['', [Validators.required, Validators.email]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly rootService: RootService,
  ) {}

  ngOnInit() {
    this.refresh();
  }

  createClient() {
    if (this.form.invalid || this.isSaving) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.temporaryPassword = '';

    this.rootService.createClient(this.form.getRawValue()).pipe(
      timeout(ACTION_TIMEOUT_MS),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: (response) => {
        this.temporaryPassword = response.temporaryPassword;
        this.form.reset({ legalName: '', document: '', ownerEmail: '', repeatOwnerEmail: '' });
        this.refresh();
      },
      error: (error: unknown) => {
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  blockClient(client: RootClient) {
    const reason = window.prompt('Block reason', client.blockedReason ?? 'Financial pending');
    if (!reason) {
      return;
    }

    this.rootService.blockClient(client.id, reason).subscribe(() => this.refresh());
  }

  unblockClient(client: RootClient) {
    this.rootService.unblockClient(client.id).subscribe(() => this.refresh());
  }

  private refresh() {
    this.refreshSubject.next();
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' ') : message ?? 'Could not create client.';
    }

    return 'Could not create client.';
  }
}
