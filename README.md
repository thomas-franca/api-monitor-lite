# API Monitor Lite

Fullstack API monitoring app built for a GitHub portfolio with NestJS, Angular and PostgreSQL.

The project simulates a small SaaS-style monitoring platform: a Root user manages client accounts, each client has its own workspace, and multiple users can collaborate on the same set of API monitors with role-based permissions.

## Demo Access

Use these credentials after running the seed.

Root panel:

- URL: `http://localhost:4200/root/login`
- Email: `root@github-demo.local`
- Password: `RootDemo123!`

Demo client workspace:

- URL: `http://localhost:4200/login`
- Email: `owner@demo-client.local`
- Password: `DemoClient123!`
- Client ID: `client:1000001`

## How to Use the Demo

1. Start the database, backend and frontend using the commands in [Local Setup](#local-setup).
2. Run `npm run prisma:seed` inside `backend/` to reset the database to the demo state.
3. Open `http://localhost:4200/login` and sign in with the demo client credentials.
4. Use the client workspace to:
   - view dashboard metrics;
   - create, pause and delete monitors;
   - open a monitor detail page;
   - run manual checks;
   - inspect latency history and recent checks;
   - view alert events.
5. Open `http://localhost:4200/root/login` and sign in with the Root credentials.
6. Use the Root panel to:
   - view client accounts;
   - block or unblock a client account;
   - review support tickets opened by blocked clients.

Role behavior in the demo:

- `OWNER` can manage users, monitors and support requests.
- `ADMINISTRATOR` can manage users and monitors, except Owner access.
- `DEVELOPER` can create, pause and run monitors, but cannot delete monitors or manage users.

## Stack

- Backend: NestJS, Prisma, PostgreSQL, JWT, `@nestjs/schedule`
- Frontend: Angular, Angular Material, Chart.js
- Infra: Docker Compose for local PostgreSQL

## Features

- Root panel for managing client accounts and support tickets.
- Multi-tenant client workspaces with shared monitors.
- Roles:
  - `OWNER`: full access.
  - `ADMINISTRATOR`: full access except changing Owner access.
  - `DEVELOPER`: can create, pause and run monitors, but cannot manage users or delete monitors.
- JWT authentication for Root and client users.
- Forced password change support for temporary passwords.
- Client blocking with visible block reason and support ticket flow.
- Monitor CRUD scoped by client account.
- Manual and scheduled HTTP/HTTPS `GET` checks.
- Latency chart and recent check history.
- Alert events after two consecutive failures.
- Seed script with demo data and generic credentials.

## Local Setup

Run all commands from:

```bash
C:\Users\ohzyn\Documents\Projetos\API Monitor Lite
```

Start PostgreSQL:

```bash
docker compose up -d
```

Install backend dependencies and apply migrations:

```bash
cd backend
npm install
npm run prisma:generate
npx prisma migrate deploy
```

Create the demo database:

```bash
npm run prisma:seed
```

Start the backend:

```bash
npm run start:dev
```

In another terminal, start the frontend:

```bash
cd frontend
npm install
npm start
```

## URLs

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:3000`
- Health check: `http://localhost:3000/health`
- PostgreSQL: `localhost:5433`

## Useful Commands

Backend:

```bash
cd backend
npm run build
npm test -- --runInBand
npm run prisma:seed
npm run start:dev
```

Frontend:

```bash
cd frontend
npm run build
npm start
```

Reset the local database to the demo state:

```bash
cd backend
npm run prisma:seed
```

## Architecture Notes

- `ClientAccount` is the tenant boundary. Monitors, alerts, users and tickets are scoped by `clientAccountId`.
- `RootUser` is separate from normal users and uses a separate Root login flow.
- The backend enforces permissions with guards and service-level checks; frontend role gates are only UX.
- Client blocking is enforced by the backend with HTTP `423 Locked`.
- Prisma migrations define the schema, while `prisma/seed.js` provides a clean demo dataset.
- Scheduled checks run once per minute and pick active monitors whose `nextCheckAt` is due.
- Alerts are persisted in the database only; email/webhook delivery is intentionally outside this MVP.
