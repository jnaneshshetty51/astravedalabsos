# AgencyOS — Astraveda Labs

> A full-stack Agency Operating System for managing leads, sales, projects, billing, and client communication in one platform.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + Tailwind CSS |
| Backend | NestJS + Passport JWT |
| Database | PostgreSQL + Prisma ORM |
| Queue | BullMQ + Redis |
| Real-time | Socket.io WebSockets |
| Monorepo | Turborepo + pnpm workspaces |

---

## Project Structure

```
astravedalabsos/
├── apps/
│   ├── web/              # Next.js frontend (port 3000)
│   └── api/              # NestJS backend (port 4000)
├── packages/
│   └── shared/           # Shared TypeScript types
├── docker-compose.yml    # PostgreSQL + Redis
├── .env.example
└── turbo.json
```

---

## Modules (18)

| # | Module | Description |
|---|--------|-------------|
| 1 | Lead CRM | Meta API → auto-capture → assign → notify |
| 2 | Sales Pipeline | Kanban deal stages → proposals → close |
| 3 | Client Management | Profiles, contacts, contracts |
| 4 | Project Management | Status pipeline per service type |
| 5 | Task Management | Kanban board with assignments |
| 6 | Team Management | Roles, permissions, performance |
| 7 | Client Portal | Client login → projects, files, invoices |
| 8 | File Management | S3 uploads per project/task |
| 9 | Billing | Invoices + payment tracking (Razorpay/Stripe) |
| 10 | Reports & Analytics | Sales, project, marketing metrics |
| 11 | Automation Engine | Trigger-based automations with BullMQ |
| 12 | Notification System | In-app + email + WhatsApp |
| 13 | Communication Hub | Internal + client channels |
| 14 | Knowledge Base | Team SOPs and playbooks |
| 15 | Integrations | Meta Ads, WhatsApp, Slack, GitHub |
| 16 | Campaign Tracking | CPL, ROAS, campaign metrics |
| 17 | Webhooks | Meta lead form webhook receiver |
| 18 | Admin Panel | System config and audit logs |

---

## Setup

### 1. Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Docker (for PostgreSQL + Redis)

### 2. Install dependencies

```bash
pnpm install
```

### 3. Start infrastructure

```bash
docker-compose up -d
```

This starts:
- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`
- Adminer (DB UI) on `localhost:8080`

### 4. Configure environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 5. Run database migrations

```bash
pnpm db:migrate
```

### 6. Start development servers

```bash
pnpm dev
```

- Frontend: http://localhost:3000
- API: http://localhost:4000
- API Docs (Swagger): http://localhost:4000/api/docs
- Client Portal: http://localhost:3000/portal

---

## API Endpoints

All endpoints are prefixed with `/api`.

| Resource | Base Path |
|----------|-----------|
| Auth | `/api/auth` |
| Users | `/api/users` |
| Leads | `/api/leads` |
| Deals | `/api/deals` |
| Clients | `/api/clients` |
| Projects | `/api/projects` |
| Tasks | `/api/tasks` |
| Invoices | `/api/invoices` |
| Campaigns | `/api/campaigns` |
| Reports | `/api/reports` |
| Automation | `/api/automation` |
| Files | `/api/files` |
| Notifications | `/api/notifications` |
| Communication | `/api/communication` |
| Knowledge Base | `/api/knowledge-base` |
| Webhooks | `/api/webhooks` |
| Portal | `/api/portal` |

Full interactive docs: http://localhost:4000/api/docs

---

## Meta Ads Webhook Setup

1. Set `META_VERIFY_TOKEN` in `.env`
2. Configure webhook URL in Meta Business Manager:
   ```
   https://your-domain.com/api/webhooks/meta
   ```
3. Subscribe to `leadgen` events on your page

---

## Environment Variables

See [`.env.example`](.env.example) for all required variables grouped by:
- Database
- Auth (JWT)
- Meta Ads API
- WhatsApp Business API
- Email (SMTP)
- Payments (Razorpay / Stripe)
- Storage (AWS S3)
- Redis
- Integrations (Google, Slack, GitHub)
- AI (Anthropic Claude)

---

## Database Schema

18 core tables. See [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma):

`users` · `refresh_tokens` · `leads` · `deals` · `proposals` · `clients` · `contact_persons` · `client_portal_users` · `projects` · `project_members` · `milestones` · `tasks` · `task_comments` · `files` · `invoices` · `payments` · `notifications` · `channels` · `messages` · `activities` · `knowledge_articles` · `automations` · `automation_steps` · `campaigns`

---

## User Roles & Permissions

| Role | Access |
|------|--------|
| SUPER_ADMIN | Everything |
| ADMIN | Everything except system config |
| SALES | Leads, Deals, their Clients |
| PROJECT_MANAGER | Projects, Tasks, Team |
| DEVELOPER | Assigned Projects & Tasks |
| DESIGNER | Assigned Projects & Tasks |
| MARKETER | Campaigns, Reports |
| AUTOMATION_ENGINEER | Automation module |
| ACCOUNT_MANAGER | Assigned Clients & Projects |
| CLIENT | Portal only |

---

*Built by Astraveda Labs — astravedalabs.com*
