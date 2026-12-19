# Support Ticket AI SaaS

Multi-tenant-style support ticket system with built-in AI-style classification: lexicon sentiment analysis, rule-based priority prediction, and automatic category tagging — plus an analytics dashboard. Node.js standard library only, zero dependencies, no external AI API calls.

> **Demo note:** All tenants, users, and tickets are fictional sample data. Demo credentials below are demo-only and must never be reused in production.

## Problem statement
Support teams triage tickets manually: urgent, angry customers wait behind routine requests, and multi-tenant SaaS products must never leak one customer's tickets to another. This project auto-classifies every ticket on creation and enforces tenant isolation on every read/write.

## Key features
- **Tenant isolation** — every ticket query is scoped by the session's `tenantId`; cross-tenant access returns 404.
- **Auth** — scrypt-hashed passwords (`node:crypto`), random token sessions with expiry, roles `admin` / `agent` / `customer` (customers cannot change ticket status).
- **Ticket workflow** — `open → in_progress → resolved → closed` (with reopen paths); invalid transitions return 409.
- **AI classification module** (`src/ai.js`) — sentiment (positive/negative/neutral via lexicon), priority (`low`–`critical` from urgency keywords + sentiment), category (`billing`/`account`/`technical`/`feature`/`general`), each with human-readable reasons.
- **Analytics** — tickets by priority/sentiment/status/category and average resolution hours, per tenant.
- **Responsive dashboard** — login, stats, priority filter, create-ticket form, status buttons; works on mobile/tablet/desktop.
- JSON-file database with fictional seed data; input validation and JSON error responses throughout.

## Tech stack
Node.js ≥18 (stdlib `http`, `crypto`, `fs`), vanilla HTML/CSS/JS. No npm dependencies.

## Installation & run
```bash
# no install step needed (zero dependencies)
npm start            # http://localhost:3000  (PORT env to change)
npm test             # node --test tests/
```
Demo logins (demo-only): `admin@acme.demo` / `demo1234`, `agent@acme.demo` / `demo1234`, `admin@globex.demo` / `demo1234`. Log in as each tenant to see isolation.

## Folder structure
```
src/ai.js        sentiment + priority + category classification
src/auth.js      scrypt hashing, token sessions
src/store.js     JSON store, seed data, workflow, analytics
src/server.js    REST API + static dashboard
public/index.html responsive dashboard
tests/           node:test suites (AI, auth, isolation, workflow)
sample_data.json fictional demo data summary
```

## API documentation
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| POST | `/api/login` | – | `{email,password}` → `{token,user}` |
| GET | `/api/tickets` | Bearer | Own-tenant tickets |
| POST | `/api/tickets` | Bearer | Create + auto-classify `{title,description}` |
| PATCH | `/api/tickets/:id/status` | Bearer (not customer) | `{status}` workflow transition |
| GET | `/api/analytics` | Bearer | Counts by priority/sentiment/status/category, avg resolution hours |

## Database schema (JSON file `data.json`, gitignored)
`tenants[{id,name}]` · `users[{id,tenantId,email,role,passwordHash}]` · `tickets[{id,tenantId,title,description,status,sentiment,sentimentScore,priority,category,createdAt,resolvedAt}]`

## Future improvements
Real database (Postgres + row-level security), refresh tokens, email ingestion, SLA timers, trained ML classifier, WebSocket live updates, pagination/search.

## License
MIT — see [LICENSE](LICENSE). Copyright 2026 Khushal Gehlot.
