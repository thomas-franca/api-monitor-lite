import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User, UserRole } from './api.types';

const TOKEN_KEY = 'api_monitor_lite_token';
const USER_KEY = 'api_monitor_lite_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject = new BehaviorSubject<User | null>(
    this.loadUser(),
  );
  readonly user$ = this.userSubject.asObservable();

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get isAuthenticated(): boolean {
    return Boolean(this.token);
  }

  get currentUser(): User | null {
    return this.userSubject.value;
  }

  get mustChangePassword(): boolean {
    return Boolean(this.currentUser?.mustChangePassword);
  }

  get isClientBlocked(): boolean {
    return this.currentUser?.clientAccount.status === 'BLOCKED';
  }

  hasAnyRole(roles: UserRole[]) {
    const role = this.currentUser?.role;
    return Boolean(role && roles.includes(role));
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(tap((response) => this.persistSession(response)));
  }

  register(name: string, email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
        name,
        email,
        password,
      })
      .pipe(tap((response) => this.persistSession(response)));
  }

  refreshUser() {
    return this.http.get<User>(`${environment.apiUrl}/auth/me`).pipe(
      tap((user) => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this.userSubject.next(user);
      }),
      map(() => void 0),
    );
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/change-password`, {
        currentPassword,
        newPassword,
      })
      .pipe(tap((response) => this.persistSession(response)));
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
    void this.router.navigateByUrl('/login');
  }

  markClientBlocked(reason: string) {
    const user = this.currentUser;
    if (!user) {
      return;
    }

    const updated: User = {
      ...user,
      clientAccount: {
        ...user.clientAccount,
        status: 'BLOCKED',
        blockedReason: reason,
      },
    };
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
    this.userSubject.next(updated);
  }

  private persistSession(response: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, response.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.userSubject.next(response.user);
  }

  private loadUser(): User | null {
    const rawUser = localStorage.getItem(USER_KEY);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as User;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
