import { UserRole } from '@prisma/client';

export type AuthUser = {
  id: string;
  email: string;
  clientAccountId: string;
  role: UserRole;
};

export type JwtPayload = {
  sub: string;
  email: string;
  clientAccountId: string;
  role: UserRole;
  type?: 'user' | 'root';
};

export type RootAuthUser = {
  id: string;
  email: string;
  type: 'root';
};

export type RootJwtPayload = {
  sub: string;
  email: string;
  type: 'root';
};
