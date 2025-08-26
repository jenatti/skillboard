# 🏗 SaaS Foundry Boilerplate

SaaS Foundry is an **opinionated monorepo starter kit** for spinning up SaaS products quickly. It’s designed to go from **prototype → production** with minimal friction, while keeping a clear path to scale on AWS.

---

## 🚀 Tech Stack Overview

### Monorepo & Tooling
- **Turborepo** → orchestrates builds/dev across apps and packages  
- **npm Workspaces** → dependency and package management  
- **TypeScript** → strongly typed backend + frontend  

### Applications
- **Web (Next.js 14, App Router)**  
  - TailwindCSS for styling  
  - Talks to API via REST  
- **API (NestJS)**  
  - Modular architecture (controllers, services, modules)  
  - Currently running JWT auth + SMTP soon  

### Database & ORM
- **Postgres (Dockerized)** as primary database  
- **Prisma ORM**  
  - Auto-generated client  
  - Declarative schema in `prisma/schema.prisma`  
  - `npx prisma studio` for GUI browsing  

### Infrastructure (Docker Compose)
- **Postgres** → app DB  
- **Redis** → cache & queue (future use)  
- **MailHog** → local SMTP email capture (`localhost:1026`, UI at `http://localhost:8026`)  
- **MinIO** → S3-compatible object storage (`localhost:9000`, UI at `http://localhost:9001`)  

### Config & Packages
- **packages/config** → central env config, validated with **Zod**  
- Other packages (`auth`, `email`, `storage`, `queue`, `observability`, `ui`) scaffolded for modular growth  

---

## 🛠 Getting Started

### 1. Clone & Install
```bash
git clone <your-repo-url> saas-foundry
cd saas-foundry
npm install
```
### 2. Bring up local infra
```bash
docker compose -f infra/docker-compose.yml up -d
```
- **Services**
- **DB** → localhost:5432
- **Redis** → localhost:6379
- **MailHog** → http://localhost:8026
- **MinIO** → http://localhost:9001

## 3. Setup Database

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
```

**Seed user/org:**
- Email: owner@example.com
- Org: Acme Inc.

**Optional:**
```bash
npx prisma studio
```
→ GUI to browse/edit database.

## 4. Run Apps

```bash
npm run dev
```

- **Web:** http://localhost:3000
- **API:** http://localhost:3001/health → `{ "ok": true }`

---

## 🔑 Key Concepts

- **Provider Abstraction:**
  - Start with free/dev providers (JWT, SMTP, MinIO, Redis).
  - Scale into AWS services (Cognito, SES, S3, SQS) by flipping .env.
- **Monorepo DX:**
  - Shared types and logic across packages/*.
  - One npm run dev boots everything.
- **Multi-Tenant Ready:**
  - User, Organization, Membership, and Project models seeded.
  - Extendable for RBAC and tenant isolation.

---

## 📦 Common Commands

| Action | Command |
|--------|---------|
| Start infra | `docker compose -f infra/docker-compose.yml up -d` |
| Stop infra | `docker compose -f infra/docker-compose.yml down` |
| Run apps | `npm run dev` |
| Prisma migrate | `npx prisma migrate dev --name <migration_name>` |
| Prisma seed | `npm run db:seed` |
| Prisma Studio (GUI) | `npx prisma studio` |

---

## 🧩 Environment & Configuration

All configuration is validated via `packages/config` (Zod). Create a `.env` in the repo root.

Minimal variables for local dev:

```bash
# Database / Infra
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_foundry?schema=public
REDIS_URL=redis://localhost:6379

# App
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001

# Auth (dev defaults are fine to start)
JWT_ACCESS_SECRET=dev_access_secret_change_me
JWT_REFRESH_SECRET=dev_refresh_secret_change_me

# Email (MailHog local)
SMTP_HOST=localhost
SMTP_PORT=1026

# Platform / Provisioning
ALLOW_SELF_SERVE_ORG=true           # if false, registration does not auto-create an org
SEED_SUPERUSER_EMAIL=admin@example.com
SEED_SUPERUSER_PASSWORD=P@ssw0rd!
```

Notes:
- Never hardcode secrets; always use env vars (validated by `@sf/config`).
- API listens on port `3001` by convention.

---

## 🔐 Auth, Tenancy, and Roles

- Multi-tenant models: `User`, `Organization`, `Membership{ userId, orgId, role }`.
- Roles per org: `OWNER`, `ADMIN`, `MEMBER`.
- Platform role (global): `SUPERUSER`.
  - SUPERUSERs can see all orgs, view/manage any org members, and create organizations via a protected endpoint.

Email verification, password reset, and invite flows are scaffolded. JWT access/refresh tokens are issued by the API and proxied by the web app.

---

## 🧪 Seeding & Test Accounts

Run seeds after migrations:

```bash
npx prisma migrate deploy
npm run db:seed
```

This will:
- Create sample orgs (`Acme`, `Globex`) and members.
- Create a SUPERUSER when `SEED_SUPERUSER_EMAIL` is set.

Default dev users (from seed):
- Owner/Admin/Member users with password `test` (see `prisma/seed.ts`).
- SUPERUSER credentials from `.env` (if provided). If not, seed falls back to a default and may use `test`.

---

## 🧭 How to Use (Local)

1) Start infra and apps (see Getting Started above).

2) Register or login at `http://localhost:3000/login`.

3) Organization provisioning modes:
- When `ALLOW_SELF_SERVE_ORG=true`: registration with `orgName` creates an `Organization` and an `OWNER` membership for the new user.
- When `ALLOW_SELF_SERVE_ORG=false`: registration creates only the `User`. A SUPERUSER must create orgs and invite users.

4) SUPERUSER capabilities:
- See all orgs at `http://localhost:3000/orgs` (Next.js proxies to API `GET /orgs`).
- View any org’s members: `http://localhost:3000/orgs/:orgId/members`.
- Create orgs using the platform endpoint (see API below) or via a simple proxy route: `POST /api/platform/orgs` with `{ "name": "Acme Two" }`.

---

## 🔌 API Quick Reference

Base URL (local): `http://localhost:3001`

Auth
- `POST /auth/register` → { email, password, orgName? }
- `POST /auth/login` → returns `{ accessToken }` and sets `refresh_token` cookie
- `GET /auth/me` → current user, memberships, platformRole
- `POST /auth/logout`

Orgs (tenant & platform)
- `GET /orgs` → SUPERUSER: all orgs; regular users: orgs from memberships
- `GET /orgs/:orgId/members` → requires membership (SUPERUSER bypasses guard)
- `PATCH /orgs/:orgId/members/:userId` → change role (OWNER/ADMIN only)
- `DELETE /orgs/:orgId/members/:userId`
- `POST /platform/orgs` → SUPERUSER only, body `{ name: string }`

Next.js proxy routes (web)
- `POST /api/platform/orgs` → forwards to API with auth and cookies preserved
- `GET /api/auth/me`, `POST /api/auth/login`, etc. → forwarders to API

---

## 🧰 Development Tips

- Prisma Studio: `npx prisma studio` (browse/edit DB)
- Reset DB (dev):
  ```bash
  docker compose -f infra/docker-compose.yml down -v  # drops volumes
  docker compose -f infra/docker-compose.yml up -d
  npx prisma migrate deploy
  npm run db:seed
  ```
- Port in use? Free API port 3001:
  ```bash
  lsof -ti:3001 | xargs kill -9
  ```

---

## 🧱 Project Structure

```
apps/
  api/   # NestJS API (port 3001)
  web/   # Next.js app (port 3000), proxy routes under app/api
packages/
  config/  # @sf/config zod-validated env loader
  ...      # other shared packages (auth, email, storage, ui, etc.)
infra/
  docker-compose.yml  # postgres, redis, mailhog, minio
prisma/
  schema.prisma
  migrations/
  seed.ts
```

---

## ✅ Acceptance Notes

- API listens on port 3001.
- All secrets and URLs come from `@sf/config` (Zod validation).
- Multi-tenant scoping enforced by guards; SUPERUSER bypasses tenant membership.
- Self-serve org creation toggled by `ALLOW_SELF_SERVE_ORG`.

---

## 🆘 Troubleshooting

- Prisma error "table does not exist": Run `npx prisma migrate deploy` then `npx prisma generate`.
- 500 on `/api/auth/me`: ensure API is running and `.env` is loaded; restart API after `.env` changes.
- SUPERUSER login fails: re-check `.env` for `SEED_SUPERUSER_EMAIL/PASSWORD` and re-run `npm run db:seed`.

