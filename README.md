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
