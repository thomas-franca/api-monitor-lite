export type UserRole = 'OWNER' | 'ADMINISTRATOR' | 'DEVELOPER';
export type ClientAccountStatus = 'ACTIVE' | 'BLOCKED';
export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export type ClientAccount = {
  id: string;
  publicIdentifier: string;
  legalName: string;
  document: string;
  status: ClientAccountStatus;
  blockedReason: string | null;
  blockedAt?: string | null;
  createdAt?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
  clientAccount: ClientAccount;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
};

export type AccountUser = Pick<
  User,
  'id' | 'name' | 'email' | 'role' | 'mustChangePassword' | 'isActive' | 'createdAt'
>;

export type CreatedAccountUser = {
  user: AccountUser;
  temporaryPassword: string;
};

export type SupportTicket = {
  id: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  createdAt: string;
  clientAccount?: Pick<ClientAccount, 'id' | 'publicIdentifier' | 'legalName' | 'status'>;
  openedBy?: Pick<User, 'id' | 'name' | 'email' | 'role'>;
};

export type RootAuthResponse = {
  root: { id: string; name: string; email: string };
  accessToken: string;
};

export type RootClient = ClientAccount & {
  users: Pick<User, 'id' | 'name' | 'email' | 'isActive'>[];
  _count: { users: number; monitors: number; supportTickets: number };
};

export type CreatedRootClient = {
  client: RootClient;
  temporaryPassword: string;
};

export type CheckStatus = 'UP' | 'DOWN';

export type CheckResult = {
  id: string;
  monitorId: string;
  status: CheckStatus;
  httpStatusCode: number | null;
  latencyMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
};

export type Monitor = {
  id: string;
  name: string;
  url: string;
  method: 'GET';
  expectedStatusCode: number;
  intervalMinutes: number;
  timeoutSeconds: number;
  isActive: boolean;
  nextCheckAt: string | null;
  createdAt: string;
  updatedAt: string;
  checks?: CheckResult[];
};

export type AlertEvent = {
  id: string;
  message: string;
  createdAt: string;
  monitor: Pick<Monitor, 'id' | 'name' | 'url'>;
};

export type DashboardSummary = {
  totals: {
    totalMonitors: number;
    activeMonitors: number;
    checksLast24h: number;
    uptimeLast24h: number | null;
    averageLatencyMs: number | null;
  };
  recentAlerts: AlertEvent[];
  monitors: Monitor[];
};

export type CreateMonitorPayload = {
  name: string;
  url: string;
  expectedStatusCode: number;
  intervalMinutes: number;
  timeoutSeconds: number;
  isActive: boolean;
};
