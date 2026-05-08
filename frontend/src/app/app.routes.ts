import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import {
  blockedGuard,
  passwordChangeGuard,
  rootGuard,
  rootGuestGuard,
} from './core/guards/session-state.guards';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/auth.component').then((m) => m.AuthComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'change-password',
    loadComponent: () =>
      import('./features/auth/change-password.component').then(
        (m) => m.ChangePasswordComponent,
      ),
    canActivate: [passwordChangeGuard],
  },
  {
    path: 'blocked',
    loadComponent: () =>
      import('./features/blocked/blocked.component').then(
        (m) => m.BlockedComponent,
      ),
    canActivate: [blockedGuard],
  },
  {
    path: 'root/login',
    loadComponent: () =>
      import('./features/root/root-login.component').then(
        (m) => m.RootLoginComponent,
      ),
    canActivate: [rootGuestGuard],
  },
  {
    path: 'root/clients',
    loadComponent: () =>
      import('./features/root/root-clients.component').then(
        (m) => m.RootClientsComponent,
      ),
    canActivate: [rootGuard],
  },
  {
    path: 'root/support-tickets',
    loadComponent: () =>
      import('./features/root/root-support-tickets.component').then(
        (m) => m.RootSupportTicketsComponent,
      ),
    canActivate: [rootGuard],
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'monitors',
    loadComponent: () =>
      import('./features/monitors/monitors.component').then(
        (m) => m.MonitorsComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'monitors/:id',
    loadComponent: () =>
      import('./features/monitors/monitor-detail.component').then(
        (m) => m.MonitorDetailComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'alerts',
    loadComponent: () =>
      import('./features/alerts/alerts.component').then((m) => m.AlertsComponent),
    canActivate: [authGuard],
  },
  {
    path: 'users',
    loadComponent: () =>
      import('./features/users/users.component').then((m) => m.UsersComponent),
    canActivate: [authGuard],
  },
  { path: '**', redirectTo: '' },
];
