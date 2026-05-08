import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreatedRootClient,
  RootAuthResponse,
  RootClient,
  SupportTicket,
  SupportTicketStatus,
} from './api.types';

const ROOT_TOKEN_KEY = 'api_monitor_lite_root_token';
const ROOT_USER_KEY = 'api_monitor_lite_root_user';

@Injectable({ providedIn: 'root' })
export class RootService {
  private readonly rootSubject = new BehaviorSubject<{ id: string; name: string; email: string } | null>(
    this.loadRoot(),
  );
  readonly root$ = this.rootSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  get token() {
    return localStorage.getItem(ROOT_TOKEN_KEY);
  }

  get isAuthenticated() {
    return Boolean(this.token);
  }

  login(email: string, password: string) {
    return this.http.post<RootAuthResponse>(`${environment.apiUrl}/root/auth/login`, {
      email,
      password,
    }).pipe(tap((response) => this.persist(response)));
  }

  logout() {
    localStorage.removeItem(ROOT_TOKEN_KEY);
    localStorage.removeItem(ROOT_USER_KEY);
    this.rootSubject.next(null);
  }

  listClients() {
    return this.http.get<RootClient[]>(`${environment.apiUrl}/root/clients`);
  }

  createClient(payload: {
    legalName: string;
    document: string;
    ownerEmail: string;
    repeatOwnerEmail: string;
  }) {
    return this.http.post<CreatedRootClient>(
      `${environment.apiUrl}/root/clients`,
      payload,
    );
  }

  blockClient(id: string, reason: string) {
    return this.http.patch<RootClient>(
      `${environment.apiUrl}/root/clients/${id}/block`,
      { reason },
    );
  }

  unblockClient(id: string) {
    return this.http.patch<RootClient>(
      `${environment.apiUrl}/root/clients/${id}/unblock`,
      {},
    );
  }

  listSupportTickets() {
    return this.http.get<SupportTicket[]>(
      `${environment.apiUrl}/root/support-tickets`,
    );
  }

  updateSupportTicket(id: string, status: SupportTicketStatus) {
    return this.http.patch<SupportTicket>(
      `${environment.apiUrl}/root/support-tickets/${id}`,
      { status },
    );
  }

  private persist(response: RootAuthResponse) {
    localStorage.setItem(ROOT_TOKEN_KEY, response.accessToken);
    localStorage.setItem(ROOT_USER_KEY, JSON.stringify(response.root));
    this.rootSubject.next(response.root);
  }

  private loadRoot() {
    const raw = localStorage.getItem(ROOT_USER_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as { id: string; name: string; email: string };
    } catch {
      localStorage.removeItem(ROOT_USER_KEY);
      return null;
    }
  }
}

export { ROOT_TOKEN_KEY };
