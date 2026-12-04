# NexusOS

A multi-tenant SaaS client and billing portal. One login, several client organizations, a different role in each, and every query scoped to the organization it belongs to. Dark "obsidian" UI in English, Arabic (RTL) and German.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma on PostgreSQL (Neon in the live demo) and pdf-lib.

> **Live site:** https://nexusos-mkx-official.vercel.app/ , a hobby deployment on Vercel's free tier with a Neon Postgres database. Anyone can create their own workspace at `/signup`. The demo organizations are also there: log in with `admin@nexus.demo` / `NexusDemo#2026` (ADMIN) or `client@orbital.demo` / `NexusDemo#2026` (CLIENT). The two demo organizations are shared sample data and are read-only on the server (writes, invites, member and key changes are refused); workspaces created through signup are fully writable. Free tiers mean no uptime promise and the data can be reset or removed, so please don't store sensitive or personal customer data in it.

![English and Arabic dashboards side by side](docs/screenshots/en-ar-side-by-side.png)

<p align="center"><sub>Left: English (LTR). Right: Arabic (RTL). Same page, same data.</sub></p>

## What it does

- **Open self-signup.** A visitor registers with name, workspace name, email and password (10+ characters, a letter and a number, bcrypt-hashed) and gets a new private organization where they are ADMIN. The workspace starts empty with an onboarding card.
- **Projects / clients, invoices, team.** ADMIN and MANAGER add projects (use one per client) and create invoices (description, USD amount, paid or pending) with a downloadable PDF. ADMINs add existing registered users to the workspace as ADMIN, MANAGER or CLIENT, and remove them (the last admin cannot be removed). Per-workspace caps: 50 projects, 200 invoices, 20 active keys, 20 members.
- **Account deletion.** Signed-in users can delete their account with their password. Workspaces where they are the only member are deleted with all their data. Demo accounts are protected.
- **Workspace switcher.** A user can belong to many organizations with a different role in each (in the demo: ADMIN at Orbital Dynamics AI, MANAGER at Kinetix Robotics Corp).
- **Scoped API keys.** Minting returns the raw `nx_live_...` secret once. Only its SHA-256 hash and a masked prefix are stored. Keys can be revoked, and the `/api/v1/ping` endpoint shows bearer-key authentication end to end (hash lookup, revoked keys rejected, usage counted).
- **PDF invoices.** `GET /api/invoices/:id/pdf` renders a dark-branded invoice with pdf-lib on the server. Each PDF carries a SHA-256 fingerprint of its ledger row.
- **Project milestones, quota meter and billing ledger** per organization.
- **i18n with RTL.** EN, عربي, DE from a pill switcher. The document direction flips to RTL for Arabic. Layout uses logical Tailwind properties (`ps-`, `pe-`, `text-start`, `text-end`, `end-*`), and API keys, currency and invoice numbers stay `dir="ltr"`.
- **Command palette** (`Ctrl/Cmd + K`): switch workspace, jump to key creation, export the latest invoice.

| English | Arabic (RTL) | German |
| --- | --- | --- |
| ![EN](docs/screenshots/dashboard-en.png) | ![AR](docs/screenshots/dashboard-ar.png) | ![DE](docs/screenshots/dashboard-de.png) |

More: [one-time key reveal](docs/screenshots/key-minted-en.png), [command palette](docs/screenshots/command-palette-en.png), [MANAGER view of a second tenant](docs/screenshots/kinetix-manager-en.png), [CLIENT view (no key access)](docs/screenshots/client-role-en.png), [login](docs/screenshots/login.png).

## Multi-tenant security model

| Layer | What enforces it |
| --- | --- |
| Identity | bcrypt password hashes (passwords and emails are trimmed before use). Login and signup are rate limited (see limits below). Session is an HMAC-SHA256 signed, `httpOnly`, `SameSite=Lax` cookie with an expiry. Login always runs a bcrypt compare, so unknown emails cost the same as wrong passwords. |
| Tenant context | `resolveTenant(userId, organizationId)` reads the caller's `Membership`. No membership means no context. Routes answer **404** (not 403) for tenants you do not belong to, so ids cannot be probed. |
| Data access | Every function in `src/lib/tenant/` takes a `TenantContext` and filters by `organizationId`. Mutations match `id` **and** `organizationId` together (`updateMany`), so a key id from another tenant cannot be revoked. |
| RBAC | `can(role, permission)` in `src/lib/tenant/rbac.ts`. Checked on the server in the data layer, then mirrored in the UI. |
| API keys | 24 random bytes, `nx_live_` prefix, stored as SHA-256 hash (unique index) plus a masked display prefix. Shown once. |
| Invoices | The invoice id only picks which organization to check. Access still requires a membership there with `invoice:read`. |

Role matrix:

| Permission | ADMIN | MANAGER | CLIENT |
| --- | :-: | :-: | :-: |
| Read projects | yes | yes | yes |
| Read invoices / download PDF | yes | yes | yes |
| See API keys | yes | yes | no |
| Create / revoke API keys | yes | yes | no |
| Create projects and invoices | yes | yes | no |
| See team members | yes | yes | no |
| Add / remove members | yes | no | no |

## Project layout

```
prisma/
  schema.prisma        User, Organization, Membership(role), Project, ApiKey(hash+prefix), Invoice
  seed.ts              2 organizations, 2 users, 3 memberships, projects, keys, invoices
src/
  app/                 App Router pages and route handlers
    signup/            self-signup page
    api/keys/          POST mint, DELETE revoke
    api/projects/      POST create project
    api/invoices/      POST create invoice
    api/members/       POST add, DELETE remove member
    api/account/       DELETE own account
    api/invoices/[id]/pdf/   server-side PDF
    api/v1/ping/       bearer-key authenticated example endpoint
    api/auth/          login, signup, logout
  components/          Dashboard, LoginForm, SignupForm
  lib/
    tenant/            rbac, context, scoped queries, key lifecycle
    billing/           invoice-pdf (pdf-lib)
    auth/              signed session cookie, signup and account deletion, credential normalising
    ratelimit.ts       in-memory rate limiter
    i18n/              EN / AR / DE dictionaries (translations.ts for the dashboard, app.ts for signup, onboarding, team)
tests/                 vitest: RBAC, isolation, signup, rate limiting, projects/invoices/members, key hashing, sessions, PDF
```

## Run it

Requires Node 20+ and a Postgres database (Neon, Supabase, or local). The repo also ships an SQLite schema if you want a zero-config local run.

```bash
npm install
cp .env.example .env        # set DATABASE_URL, DIRECT_URL and SESSION_SECRET (openssl rand -hex 32)
npm run setup               # prisma db push + seed the demo tenants (only replaces the demo orgs and demo users, never real sign-ups)
npm run dev                 # http://localhost:3000
```

Zero-config local run on SQLite instead of Postgres:

```bash
cp prisma/schema.sqlite.prisma prisma/schema.prisma
echo 'DATABASE_URL="file:./dev.db"' >> .env
npm run setup:sqlite && npm run dev
```

Demo logins (password `NexusDemo#2026`):

| Email | Access |
| --- | --- |
| `admin@nexus.demo` | ADMIN at Orbital Dynamics AI, MANAGER at Kinetix Robotics Corp |
| `client@orbital.demo` | CLIENT at Orbital Dynamics AI only |

Production build: `npm run build && npm start`. The session cookie is `Secure` in production, so serve over HTTPS, or set `INSECURE_COOKIES=1` for a local http run.

Docker (app + Postgres, schema pushed and demo data seeded on first start):

```bash
export SESSION_SECRET=$(openssl rand -hex 32)
docker compose up --build   # http://localhost:3000
```

Try the key flow from a terminal:

```bash
# mint a key in the UI, then:
curl -H "Authorization: Bearer nx_live_..." http://localhost:3000/api/v1/ping
# revoke it in the UI and the same call returns 401
```

## Tests

```bash
npm test            # 51 tests against a throwaway SQLite file
npm run typecheck   # tsc --noEmit
```

The suite covers signup validation, the rate limiter, creating projects, invoices and members, isolation between a freshly signed-up user and other tenants, account deletion, the RBAC matrix, cross-tenant reads and writes, hash-only key storage, key authentication and revocation, session tamper and expiry checks, PDF output (including Arabic), invite links, and the optional email and Stripe code paths. The email and Stripe tests use mocked providers only (see Optional features).

## Postgres and SQLite

`prisma/schema.prisma` targets PostgreSQL and is what the live demo runs on. `prisma/schema.sqlite.prisma` is the same model set for SQLite, used by the test suite and by the zero-config local run. Role, status and tier are plain strings validated in TypeScript, so they can become native enums if you prefer.

## Optional features (set env vars to turn on)

Everything below is off unless configured, and the UI hides it when it is off. Copy `.env.example` and set:

| Feature | Env vars | What you get |
|---|---|---|
| Email | `EMAIL_FROM` plus `RESEND_API_KEY` or `SMTP_URL`, and `APP_URL` | Signup requires email confirmation, "Forgot password?" flow (1 hour, single-use link), invite links can be emailed |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `APP_URL` | "Pay online" on unpaid invoices via Stripe Checkout (USD). Point a Stripe webhook at `/api/stripe/webhook` for `checkout.session.completed` |

Notes:
- Turning email on makes new signups unverified until they click the link. It touches the `PendingVerification` table, so run `prisma db push` first if you upgrade an existing database.
- The webhook verifies the Stripe signature, then marks an invoice paid only if the invoice id, organization id and amount all match. Repeated events do nothing.
- **What is tested how:** token logic, request shapes, signature checks, amount and cross-tenant checks run in the unit tests against mocked providers. No real email has been sent and no real Stripe account was used, so a first live run on your own keys is still your own acceptance test. Resend only delivers to arbitrary recipients from a domain you have verified.

## Honest limits

- This is a hobby project on free tiers, not a finished product. It has no SLA, and the free database can be reset or removed.
- **Email is off on the free demo.** Without email settings there is no email verification, no password reset and no emailed invites, so a forgotten password cannot be recovered on the live demo. Invites work as copyable links instead (multi-use, expiring after 1, 3 or 7 days, MANAGER or CLIENT only, valid only while the admin who made them is still an admin, and not individually revocable). Adding a member by email reveals whether an account exists, so it is rate limited and admin only.
- **Rate limiting is best effort.** Per-IP and per-account limits live in server memory, so on serverless hosting each warm instance counts separately. Signup also has a database-backed global cap (40 new accounts per hour). There is no audit log, no CAPTCHA and no 2FA.
- **PDF fonts.** Invoices use Helvetica plus an embedded Noto Naskh Arabic font (OFL), so Arabic text is shaped and laid out right to left. Other scripts (for example Cyrillic or CJK) still show as `?`.
- Invoices are records plus a PDF. There is no tax calculation, no currency choice (USD) and online payments only exist if you configure Stripe (see Optional features). The live demo has none.
- "Tenant isolated (RLS)" in the UI means application-level scoping by `organizationId`. It is not PostgreSQL row-level security. On Postgres you could add RLS policies as a second layer.
- The PDF fingerprint lets you check a document against its ledger row. It is not a digital signature, and the invoice does not calculate tax.
- The Docker setup is written but not exercised in CI. The live demo runs on Vercel's free tier against Neon's free tier, so the first request after idle can take a second or two while Postgres wakes up.

## License

MIT
