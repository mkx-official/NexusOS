# NexusOS

A multi-tenant SaaS client and billing portal. One login, several client organizations, a different role in each, and every query scoped to the organization it belongs to. Dark "obsidian" UI in English, Arabic (RTL) and German.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma on PostgreSQL (Neon in the live demo) and pdf-lib.

> **Live demo:** https://nexusos-mkx-official.vercel.app/ , running on Vercel's free tier with a Neon Postgres database and the demo seed data. Log in with `admin@nexus.demo` / `NexusDemo#2026` (ADMIN) or `client@orbital.demo` / `NexusDemo#2026` (CLIENT). It is a portfolio demo, so please don't put anything real in it.

![English and Arabic dashboards side by side](docs/screenshots/en-ar-side-by-side.png)

<p align="center"><sub>Left: English (LTR). Right: Arabic (RTL). Same page, same data.</sub></p>

## What it does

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
| Identity | bcrypt password hashes. Session is an HMAC-SHA256 signed, `httpOnly`, `SameSite=Lax` cookie with an expiry. Login always runs a bcrypt compare, so unknown emails cost the same as wrong passwords. |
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

## Project layout

```
prisma/
  schema.prisma        User, Organization, Membership(role), Project, ApiKey(hash+prefix), Invoice
  seed.ts              2 organizations, 2 users, 3 memberships, projects, keys, invoices
src/
  app/                 App Router pages and route handlers
    api/keys/          POST mint, DELETE revoke
    api/invoices/[id]/pdf/   server-side PDF
    api/v1/ping/       bearer-key authenticated example endpoint
    api/auth/          login, logout
  components/          Dashboard, LoginForm
  lib/
    tenant/            rbac, context, scoped queries, key lifecycle
    billing/           invoice-pdf (pdf-lib)
    auth/              signed session cookie
    i18n/              EN / AR / DE dictionaries
tests/                 vitest: RBAC, isolation, key hashing, sessions, PDF
```

## Run it

Requires Node 20+ and a Postgres database (Neon, Supabase, or local). The repo also ships an SQLite schema if you want a zero-config local run.

```bash
npm install
cp .env.example .env        # set DATABASE_URL, DIRECT_URL and SESSION_SECRET (openssl rand -hex 32)
npm run setup               # prisma db push + seed demo tenants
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
npm test            # 18 tests against a throwaway SQLite file
npm run typecheck   # tsc --noEmit
```

The suite covers the RBAC matrix, cross-tenant reads and writes, hash-only key storage, key authentication and revocation, session tamper and expiry checks, and PDF output.

## Postgres and SQLite

`prisma/schema.prisma` targets PostgreSQL and is what the live demo runs on. `prisma/schema.sqlite.prisma` is the same model set for SQLite, used by the test suite and by the zero-config local run. Role, status and tier are plain strings validated in TypeScript, so they can become native enums if you prefer.

## Honest limits

- This is a portfolio project with demo data, not a finished product. There is no signup, password reset, rate limiting or audit log.
- "Tenant isolated (RLS)" in the UI means application-level scoping by `organizationId`. It is not PostgreSQL row-level security. On Postgres you could add RLS policies as a second layer.
- The PDF fingerprint lets you check a document against its ledger row. It is not a digital signature, and the invoice does not calculate tax.
- Billing is a ledger only. No payment provider is connected.
- The Docker setup is written but not exercised in CI. The live demo runs on Vercel's free tier against Neon's free tier, so the first request after idle can take a second or two while Postgres wakes up.

## License

MIT
