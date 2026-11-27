# Aegis AI: Regulatory Change & Compliance Copilot

Aegis AI reads new regulatory circulars, works out exactly what they require, checks those requirements against the
company's own policies, controls and systems, and turns every gap into an owned, dated remediation action that a
compliance officer signs off. Every AI conclusion is tied back to verbatim source text, and every human decision is
written to an append-only audit trail.

---

## 1. The problem

Regulated firms (brokers, banks, insurers, fintechs) receive a steady stream of circulars from regulators such as
SEBI, RBI, IRDAI and CERT-In. Today a compliance team has to:

1. **Read every circular in full** to find the handful of clauses that actually impose an obligation.
2. **Decide whether each obligation applies** to their kind of entity.
3. **Search internal policies, the control register and system inventories** to see whether the obligation is
   already covered, partly covered or not covered at all.
4. **Write remediation actions**, pick an accountable owner and set a realistic deadline.
5. **Prove all of this to auditors** later: who decided what, when, and based on which text.

This is slow, repetitive and error-prone. Obligations are missed, gap assessments are inconsistent between
reviewers, owners are unclear, and the evidence trail is scattered across emails and spreadsheets.

## 2. What Aegis does

| Capability | What happens |
|---|---|
| Regulation intake | A PDF circular is uploaded; its layout, clauses and footnotes are parsed page by page. |
| Obligation extraction | An LLM agent extracts each obligation with a **verbatim citation**, then reviews its own work and re-reads clauses it may have missed. Citations that do not match the source are dropped. |
| Applicability | Each obligation is checked against the company profile (entity type, business lines). |
| Gap analysis | Hybrid search (vector + keyword + graph relationships) retrieves the relevant policy sections, controls, systems and owners; the LLM judges coverage as *covered*, *partially covered* or *not covered*, citing the evidence. |
| Action planning | Open gaps are grouped into remediation actions with priority, due date (derived from the regulation's own timelines), acceptance criteria and proposed policy wording. **Every action gets an accountable owner chosen by the LLM** from the owner directory, with a deterministic fallback. |
| Human review | A compliance officer approves, edits or rejects each finding in the review queue. Nothing is final without sign-off. |
| Tracking | Actions move open → in progress → submitted → verified closed, with every change audited. |
| Policy assistant | Employees ask questions ("Can I share my OMS password?"). The answer cites approved policy text, names the owner to contact, or routes to Compliance when policy is silent. |
| Audit trail | Uploads, AI stages, reviews, edits, action updates and user administration are recorded in an append-only ledger. |

## 3. Architecture

```mermaid
flowchart LR
    subgraph Browser["React 19 + Vite SPA"]
        UI[Pages: Overview, Regulations, Review queue,<br/>Actions, Audit trail, Admin]
        RQ[TanStack Query cache]
        WSC[WebSocket client]
    end

    subgraph API["FastAPI backend"]
        MW[Security middleware<br/>headers, CORS, host check,<br/>size cap, gzip]
        AUTH[Auth: scrypt + HMAC tokens,<br/>role checks, rate limits]
        R[Routers]
        SVC[Services]
        PIPE[Circular pipeline<br/>background tasks]
        BROKER[Progress broker]
    end

    subgraph AI["AI layer"]
        EXA[Extraction agent<br/>LangGraph]
        GAP[Gap assessor]
        PLAN[Action planner +<br/>owner assigner]
        ASSIST[Policy assistant<br/>LangGraph]
        EMB[Local MiniLM embedder]
        LLM[Gemini]
    end

    subgraph Data["Storage"]
        SQL[(SQLite / Tortoise ORM<br/>WAL mode)]
        GRAPH[(Company graph:<br/>Neo4j or SQLite)]
        FILES[(Uploaded PDFs +<br/>JSON exports)]
    end

    UI --> RQ -->|HTTPS + Bearer token| MW --> AUTH --> R --> SVC
    WSC -->|WSS + token subprotocol| R
    SVC --> PIPE --> EXA & GAP & PLAN
    SVC --> ASSIST
    EXA & GAP & PLAN & ASSIST --> LLM
    GAP & ASSIST --> EMB
    PIPE --> BROKER --> WSC
    SVC --> SQL
    GAP & ASSIST & PLAN --> GRAPH
    SVC --> FILES
```

### 3.1 Processing pipeline

Uploading a circular returns immediately (`202 Accepted`); the work runs as a background task and streams progress
over a WebSocket. Each stage writes a processing event, so a page reload replays history before streaming live.

```
queued → parsing → structuring → extracting → consolidating → extracted
       → analysing → analysed (plain-language summary, JSON export)
       → planning → planned                       (or failed, with the reason)
```

1. **Layout and structure**: PyMuPDF reads text with positions; clauses, sub-clauses and footnotes are recovered.
2. **Extraction agent** (LangGraph): batches of clauses are extracted in parallel; a review step retries failed
   batches and re-reads "shall/must" clauses that produced nothing.
3. **Consolidation**: near-duplicate obligations are merged (embedding similarity) and every citation is verified
   against the source text.
4. **Applicability**: vector similarity plus an LLM check against the company profile.
5. **Gap analysis**: for each obligation, hybrid retrieval over the company graph (policy sections, controls,
   systems, owners), then an LLM coverage judgement. Evidence quotes are verified; ungrounded verdicts are
   downgraded.
6. **Action plan**: open gaps become actions with owner, priority, due date and draft policy text. Owners not
   chosen by the planner are assigned by a dedicated owner-assignment call; a startup backfill assigns owners to
   any legacy actions without one.

### 3.2 Trust and verification

The LLM is never trusted blindly:

- **Citations are checked**: obligation citations, gap evidence and assistant quotes must match the stored text
  (normalised, near-verbatim) or they are discarded.
- **Verdicts need evidence**: a gap verdict or assistant answer with no verified citation is downgraded
  (`unclear` / ungrounded).
- **Owners are validated**: the assistant's "contact" must be the owner of something it cites; the planner's owner
  must exist in the directory.
- **Context snapshots**: each assessment and assistant exchange stores the exact context it was based on and its
  SHA-256 hash, so a past answer can be re-checked against the policy text of the time.
- **Human sign-off**: findings stay in the review queue until a compliance officer approves, edits or rejects them.

### 3.3 Roles

| Role | Can do |
|---|---|
| **Compliance Officer** | Upload regulations, review and sign off findings, edit drafts, track and verify actions, use the assistant. |
| **Administrator** | Manage users and roles, maintain knowledge sources and the company graph, upload and remove regulations. |

Responsible owners (e.g. CISO, Head of IT) are **not** sign-in accounts: they are records seeded from the company
graph and assigned to actions.

### 3.4 Tech stack

- **Frontend**: React 19, Vite 8, TanStack Query 5, Tailwind CSS 4, lucide icons.
- **Backend**: Python 3.12, FastAPI, Starlette, Tortoise ORM (SQLite, WAL), LangGraph, google-genai (Gemini),
  sentence-transformers (local MiniLM, 384-d), PyMuPDF, optional Neo4j 5.
- **Testing**: pytest + pytest-asyncio (backend), Vitest + jsdom (frontend).
- **Security tooling**: bandit (static analysis), pip-audit and npm audit (dependency CVEs).

## 4. Repository layout

```
backend/
  main.py                 app factory, middleware, startup (DB init, seeding, graph load, owner backfill)
  config.py               every setting, read from the environment / backend/.env
  routers/                HTTP + WebSocket endpoints (thin: validation, auth, error mapping)
  services/
    circulars/            upload, storage, pipeline, extraction agent, structurer, consolidator, summariser
    gap_analysis/         evidence retrieval and coverage assessment
    action_plans/         planner, owner assigner, backfill, action tracking
    assistant/            policy assistant agent, retrieval, answer verification
    company_graph/        Neo4j and SQLite graph access, hybrid search
    findings/             review queue and sign-off
    auth/                 password hashing, tokens, user admin, seeding
  repositories/           database access (Tortoise ORM)
  database/               models, connection, startup schema upgrade
  prompts/                LLM system instructions and prompt builders
  schemas/                Pydantic request/response and LLM output models
  utils/                  LLM client, embedder, rate limiter, HTTP security middleware
  documents/, data/       sample company handbook, control register and extracted graph
  tests/                  unit/ and api/ test suites
frontend/
  src/api/                HTTP client, endpoints, WebSocket, server-to-UI mappers
  src/hooks/              one TanStack Query hook per backend operation
  src/pages/, components/ UI
  tests/                  Vitest unit tests
```

## 5. Getting started

### Prerequisites

- Python 3.12, Node.js 20+.
- A Gemini API key (LLM features are disabled without it; the rest of the app still runs).
- The MiniLM embedding model in `Embedding_model/` (path configurable with `EMBED_MODEL_PATH`).
- Optional: Neo4j 5 (set `NEO4J_FLAG=false` to keep the company graph in SQLite instead).

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env           # then set GEMINI_API_KEY, SEED_USER_PASSWORD, etc.
python main.py                   # http://127.0.0.1:8000
```

On first start the database is created, sign-in accounts and responsible owners are seeded, and the company graph is
loaded from `data/arthveda_org_graph.extracted.json` if the graph store is empty.

### Frontend

```bash
cd frontend
npm install
copy .env.example .env           # VITE_API_BASE_URL=http://127.0.0.1:8000
npm run dev                      # http://localhost:5173
```

Seeded accounts (password = `SEED_USER_PASSWORD`):

| Account | Role |
|---|---|
| `ananya.rao@arthveda.in` | Compliance Officer |
| `admin@aegis.ai` | Administrator |

## 6. Testing

```bash
# Backend: unit tests + API security tests (no LLM, no embedding model, throwaway database)
cd backend
pip install -r requirements-dev.txt
python -m pytest                       # add --cov=. --cov-report=term-missing for coverage

# Frontend
cd frontend
npm test
npm run lint
```

- `backend/tests/unit/`: password hashing and tokens, rate limiter, file-name sanitising and storage, security
  middleware, config parsing, owner fallback, assistant citation and contact verification.
- `backend/tests/api/`: the real routers and middleware against a temporary SQLite database, with the LLM pipeline
  and assistant replaced by fakes. It covers authentication on every route, role enforcement, brute-force lockout,
  session revocation on suspension, CORS, host checking, security headers, upload validation, audit attribution,
  assistant rate limiting, WebSocket authentication and the schema upgrade.
- `frontend/tests/`: API client (token handling, session expiry, error messages), WebSocket token transport,
  mappers, validation, clause-to-page lookup.

## 7. Security (VAPT readiness)

The controls below map to the OWASP Top 10 / ASVS areas a VAPT normally probes.

| Area | Control |
|---|---|
| Authentication | scrypt password hashes (per-user salt); HMAC-SHA256 signed tokens with expiry; constant-time comparisons; identical response and timing for unknown email vs wrong password. |
| Brute force | Failed sign-ins are limited per account+client and per client (`LOGIN_MAX_FAILURES` / `LOGIN_WINDOW_SECONDS`); excess attempts get `429` with `Retry-After`. |
| Session | Every request re-loads the account, so suspending a user or changing their role takes effect immediately. Tokens are never put in URLs; the WebSocket carries them as a subprotocol. |
| Access control | Every API route requires a valid session (except `/api/health`). Admin-only: user management, graph extract/ingest, deleting regulations. Officer-only: finding sign-off. |
| Non-repudiation | The actor in the audit trail, uploads, deletions and assistant history always comes from the session, never from the request body. Assistant history is private to each person. |
| Input validation | Pydantic models with length limits on every input; PDF magic-byte check; upload size cap (`MAX_UPLOAD_MB`) and a global request-body cap enforced before the body is read; client file names sanitised; stored files named by SHA-256 with a fixed `.pdf` extension (no path traversal); file serving confined to the upload directory. |
| Injection | ORM queries throughout; the one raw SQL statement uses bound parameters; Neo4j queries are parameterised and full-text input is Lucene-escaped. |
| Transport & headers | `X-Content-Type-Options`, `X-Frame-Options: DENY`, deny-by-default `Content-Security-Policy`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cross-Origin-Opener/Resource-Policy`, `Cache-Control: no-store`, HSTS on HTTPS; `Server` header removed. The production frontend build ships its own CSP. |
| CORS / host | Explicit origin allow-list (`CORS_ORIGINS`), no credentials mode, limited methods and headers; `TrustedHostMiddleware` against Host-header attacks (`ALLOWED_HOSTS`); WebSocket origin checked. |
| Information exposure | Interactive API docs off by default (`ENABLE_API_DOCS`); unhandled errors return a generic message and are logged server-side; upstream (Neo4j/LLM) errors are not echoed to clients; no source maps in the production build. |
| Abuse / cost | Per-user rate limit on the assistant (`ASSISTANT_PER_MINUTE`); bounded LLM concurrency (`EXTRACTION_CONCURRENCY`). |
| Secrets | All secrets come from the environment / `backend/.env` (git-ignored); the token-signing key is generated securely if not provided; a startup warning is logged while the demo seed password is in use. |
| Supply chain | Pinned Python dependencies; `pip-audit`, `npm audit` and `bandit` report no known issues at the time of writing. |

**Before going live**:

1. Set a strong `SEED_USER_PASSWORD` and `AUTH_SECRET`, and change seeded passwords.
2. Serve both frontend and API over HTTPS behind a reverse proxy (TLS 1.2+), and set `FORWARDED_ALLOW_IPS` to the proxy.
3. Set `CORS_ORIGINS` and `ALLOWED_HOSTS` to the real frontend origin and API host name.
4. Have the web server add `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY` to the
   frontend's HTML responses (a `<meta>` CSP cannot set frame-ancestors).
5. Keep `ENABLE_API_DOCS=false`.
6. Run `pip-audit -r requirements.txt`, `npm audit` and `bandit -r backend -x backend/venv,backend/tests` in CI.

## 8. Scalability and performance

- **Non-blocking API**: uploads return `202` at once; extraction, gap analysis and planning run as background tasks
  with progress over WebSockets, so request latency does not depend on LLM latency.
- **Bounded parallelism**: extraction batches run concurrently up to `EXTRACTION_CONCURRENCY`; CPU-bound work
  (PDF parsing, embeddings, password hashing) runs in worker threads, off the event loop.
- **Content-addressed uploads**: identical PDFs are detected by SHA-256 and not re-processed unless forced.
- **Database**: SQLite in WAL mode (concurrent readers with a writer), `synchronous=NORMAL`, a busy timeout instead
  of lock errors, and indexes on lookup columns. List endpoints have upper bounds (`limit` caps).
- **Transport**: gzip for responses over 1 KB; the frontend caches with TanStack Query and only polls while
  something is processing.
- **Embeddings**: computed locally (no per-call API cost) and cached on graph nodes.

**Scaling out**: the progress broker, background task registry and rate limiters live in process memory, so the
app is designed to run as **one worker per instance**. To run several replicas:

- move the database to PostgreSQL (Tortoise supports it with a connection-string change);
- move background processing to a queue (e.g. Redis + a worker pool) and progress fan-out to Redis pub/sub;
- enforce rate limits at the reverse proxy or in Redis;
- keep the company graph in Neo4j (`NEO4J_FLAG=true`).

## 9. API overview

All routes except `/api/health` and `/api/auth/login` need `Authorization: Bearer <token>`.

| Method & path | Purpose |
|---|---|
| `POST /api/auth/login`, `GET /api/auth/me` | Sign in, current user |
| `GET/POST /api/users`, `PATCH /api/users/{id}` | User administration (admin) |
| `GET/POST /api/circulars`, `GET/DELETE /api/circulars/{id}` | List, upload, view, remove regulations |
| `GET /api/circulars/{id}/source` | Original PDF (inline) |
| `GET /api/circulars/{id}/clauses \| obligations \| events \| gaps \| action-plan \| export` | Results of each stage |
| `POST /api/circulars/{id}/reprocess \| gap-analysis \| action-plan` | Re-run stages |
| `WS /ws/circulars/{id}` | Live progress (token as subprotocol `aegis.bearer`) |
| `GET /api/findings`, `PATCH /api/findings/{id}/review` | Review queue and sign-off |
| `GET /api/actions`, `PATCH /api/actions/{code}` | Remediation tracking |
| `GET /api/owners` | Responsible owner directory |
| `GET/POST /api/audit` | Audit trail |
| `POST /api/assistant/ask`, `GET /api/assistant/history` | Policy assistant |
| `POST /api/graph/extract \| ingest`, `GET /api/graph/summary` | Company knowledge graph (admin) |

Set `ENABLE_API_DOCS=true` locally to browse the full OpenAPI schema at `/docs`.
