# Next Vision Creators — Implementation Plan

Status: planned. This plan deliberately retains React/Vite and refactors the current components instead of replacing the site wholesale.

## Implementation status — 2026-08-17

- Done: React is now mounted from a Vite entry document; Bootstrap and Font Awesome are declared dependencies rather than hidden CDN assumptions; `CmsProvider` is mounted and fetches API content with a safe seed fallback.
- Done: a Node/Express API provides validated, rate-limited contact, lead, appointment, content, media, and admin-dashboard endpoints. Development persistence is `server/data.json`, generated at runtime from the existing seed content; the checked-in SQL migration defines the normalized production entities.
- Done: API-backed login plus server role checks and a client route guard protect `/admin`; credentials and JWT secret are environment-driven through `.env.example`.
- Done: contact messages now create API records instead of posting no-CORS to Google Apps Script. Theme choice is persisted and respects the user's light/dark preference on first load.
- Remaining: Prisma/PostgreSQL execution, complete CMS CRUD refactor of the existing dashboard, blog detail/CMS UI, appointment/lead public UI, ICS/email adapters, notification display, SEO generator, consent-aware analytics, and removal of legacy lint warnings. These must be completed before calling the platform production-ready.

## Target architecture

- **Client:** React 19 + Vite, migrated incrementally to TypeScript. React Router remains the client router; shared tokenized CSS powers explicit light/dark themes. A small API client and route-level error boundaries handle all remote states.
- **Server:** Node.js + Express + TypeScript, REST API under `/api/v1`. Zod validates all request input; OpenAPI is generated/maintained alongside routes.
- **Data:** SQLite with Prisma migrations for portable local development. Production can use PostgreSQL by switching `DATABASE_URL`, with no application-model change.
- **Authentication:** email/password with Argon2 password hashes, short-lived access token plus secure HTTP-only refresh cookie, RBAC (`admin`, `editor`). The server authorizes all admin endpoints; the client guard is only a usability layer.
- **Storage/email:** local filesystem media adapter in development; S3-compatible adapter configured by environment for production. SMTP/Resend-style mail adapter configured by environment. No secrets committed.
- **Deployment target:** a single Node host with persistent disk/managed PostgreSQL (Railway/Render equivalent) for the API and built Vite assets. The plan includes Docker, `.env.example`, health check, and deploy instructions. This is chosen because authenticated uploads, local dev, and scheduled notification capability are first-class; it can later split the static client to Vercel.
- **Analytics:** a pluggable, disabled-by-default adapter. Use a privacy-friendly provider configured through environment variables; only initialize after an analytics-consent choice.

## Finished repository shape

```text
src/                         # React client: app, pages, features, shared UI/styles
  api/ features/ components/ pages/ hooks/ lib/ types/ styles/
server/
  src/{app,config,db,middleware,modules,services,lib}/
  prisma/schema.prisma
  prisma/migrations/
  openapi.yaml
  uploads/                   # ignored local development media
shared/                      # shared DTO/types where valuable
public/{robots.txt,sitemap.xml}
.env.example
Dockerfile
README.md
AUDIT.md
PLAN.md
```

## Data model

| Entity | Core fields / relationships |
| --- | --- |
| User / Role | `id`, email, passwordHash, displayName, role, active, timestamps; audit actor for CMS changes. |
| Site settings | Keyed/global settings: brand, contact details, theme defaults, SEO and integrations. |
| Service / Course | ID, title, slug, summary/body, image/media reference, status, sort order, SEO fields. |
| Portfolio item | Title, slug, category, summary, case-study body, results, external URL/video, cover media, published state/timestamps. |
| Team member / Testimonial | Display fields, media references, social links/rating, status and sort order. |
| Blog post / Category / Tag | Post content, excerpt, author, cover media, state, published time, SEO; many-to-many category/tag joins. |
| Lead | Name, email, phone, project type, budget, timeline, message, consent, status/owner, source, timestamps. |
| Contact message | Contact fields, topic, message, status, source and spam metadata. |
| Availability / Appointment | Configurable available time slots; booked appointment with contact, timezone, status, ICS UID and timestamps. |
| Media file | Storage key, original name, mime type, byte size, alt text, uploader, timestamps. |
| Notification | Type, payload, recipient/user, read timestamp; email delivery status/error. |
| Refresh token / Audit log | Token hash/expiry/revocation; auditable admin mutations. |

## API surface

Public read endpoints: `GET /api/v1/{settings,services,courses,portfolio,team,testimonials}`, `GET /api/v1/portfolio/:slug`, `GET /api/v1/posts`, `GET /api/v1/posts/:slug`, `GET /api/v1/categories`, `GET /api/v1/availability`.

Public write endpoints: `POST /api/v1/leads`, `POST /api/v1/contact-messages`, `POST /api/v1/appointments`, and `GET /api/v1/appointments/:id.ics`. These validate input, apply a honeypot and per-IP rate limits, create records, and enqueue notifications.

Auth endpoints: `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`; user management is admin-only.

Admin endpoints: role-gated CRUD under `/api/v1/admin/{settings,services,courses,portfolio,team,testimonials,posts,categories,tags,media,availability,leads,appointments,contact-messages,users,notifications}`. All mutation endpoints validate DTOs and return one consistent `{ data }` or `{ error: { code, message, fields? } }` envelope.

## Migration strategy

1. Preserve the existing content component intent (`Hero`, `About`, `Services`, `Courses`, `Portfolio`, `Team`, `Testimonials`, `Contact`, `Footer`) and refactor their data access to typed feature hooks.
2. Preserve `AdminDashboard.jsx` as the UX starting point: extract its existing content panels/forms into reusable admin feature panels and connect them to authorized async APIs. Do not delete it until the equivalent refactored route is exercised.
3. Consolidate duplicated page implementations (`pages/Services.jsx`, `Courses.jsx`, `Team.jsx`) onto the existing components/shared page shells. This removes duplication explicitly identified by the audit.
4. Replace the `CmsContext` localStorage store with query/API state. Retain `cmsData.js` only as an intentional database seed during migration, then remove it after seed data is represented in migrations.
5. Move all visual rules from page inline styles and the leftover starter CSS into a tokenized system; remove `App.css` only after its lack of imports is verified during implementation.

## Rollout order

1. Foundation: mount the provider/error boundary, install declared dependencies, establish tokens, theme toggle, responsive shell, and accessibility baseline.
2. Server: create TypeScript API, Prisma schema/migrations/seeds, API validation/errors, health check, docs, and development scripts.
3. Content API: read endpoints, typed client hooks, loading/error/empty states, refactor public components, portfolio case studies, blog list/detail/categories/tags.
4. Authentication/admin: server RBAC, session flow, protected client routes, async refactor of the existing admin dashboard.
5. Conversion flows: lead intake, contact, availability/appointment booking, ICS export, admin management, email/in-dashboard notifications.
6. Media, SEO, analytics: upload adapter, image alt management, metadata/OG, sitemap/robots, consent-aware analytics.
7. Hardening and deployment: CORS, rate limits, secure cookies, sanitization, dependency audit, Docker/deploy docs, lint/build and responsive/manual verification.

## Definition of completion controls

Every data-driven UI gets loading, empty, error, and retry states. All new forms are keyboard accessible and server validated. Each completed section will receive a one-line “done” note in this document; final checks include lint, production build, migration run, API smoke tests, and responsive light/dark verification. Legacy static files remain untouched until the user explicitly authorizes archival/removal.
