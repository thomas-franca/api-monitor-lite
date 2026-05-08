import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AccountUser,
  ClientAccount,
  CreatedAccountUser,
  SupportTicket,
  UserRole,
} from './api.types';

@Injectable({ providedIn: 'root' })
export class AccountService {
  constructor(private readonly http: HttpClient) {}

  getAccount() {
    return this.http.get<ClientAccount>(`${environment.apiUrl}/account`);
  }

  listUsers() {
    return this.http.get<AccountUser[]>(`${environment.apiUrl}/account/users`);
  }

  createUser(payload: {
    name: string;
    email: string;
    repeatEmail: string;
    role: Exclude<UserRole, 'OWNER'>;
  }) {
    return this.http.post<CreatedAccountUser>(
      `${environment.apiUrl}/account/users`,
      payload,
    );
  }

  updateUserRole(id: string, role: Exclude<UserRole, 'OWNER'>) {
    return this.http.patch<AccountUser>(
      `${environment.apiUrl}/account/users/${id}/role`,
      { role },
    );
  }

  disableUser(id: string) {
    return this.http.patch<AccountUser>(
      `${environment.apiUrl}/account/users/${id}/disable`,
      {},
    );
  }

  createSupportTicket(payload: { subject: string; message: string }) {
    return this.http.post<SupportTicket>(
      `${environment.apiUrl}/support-tickets`,
      payload,
    );
  }
}
