# InterviewAI — Candidate Chat Interview Feedback

A full-stack AI-led chat interview system with real-time skill scoring and SSE-streamed feedback powered by OpenAI.

![Stack](https://img.shields.io/badge/Stack-React%20%7C%20NestJS%20%7C%20MongoDB-6c63ff)
![License](https://img.shields.io/badge/License-MIT-green)

---

## ✅ Feature Checklist

| Category | Feature | Status |
|----------|---------|--------|
| ⚙️ Testing | API unit tests (AuthService, InterviewService, FeedbackService) | ✅ |
| ⚙️ Testing | E2E integration tests (auth flow, interview flow, health) | ✅ |
| ⚙️ Testing | Frontend component tests (InterviewPage, ScoreRing) | ✅ |
| 🛡️ Production | Rate limiting (10 req/s, 100 req/min per IP) | ✅ |
| 🛡️ Production | Health check endpoint (`/api/health`) | ✅ |
| 🛡️ Production | In-memory response caching | ✅ |
| 🛡️ Production | Structured HTTP request logging | ✅ |
| 🤖 AI | OpenAI GPT-4o-mini integration | ✅ |
| 🤖 AI | Graceful mock fallback (no API key needed) | ✅ |
| 🔄 Streaming | SSE word-by-word real-time feedback display | ✅ |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript, React Router v6, **TanStack Query v5** |
| HTTP Client | Native `fetch` (no axios) |
| Backend | **NestJS** (Node.js), Passport + JWT |
| AI Analysis | **OpenAI GPT-4o-mini** (falls back to mock if key not set) |
| Real-time | **SSE (Server-Sent Events)** — word-by-word streaming feedback |
| Caching | **NestJS Cache Manager** — in-memory, per-endpoint TTL |
| Database | MongoDB via Mongoose |
| Container | Docker + Docker Compose (with health checks) |
| Tests | Jest + Supertest (backend), Vitest + Testing Library (frontend) |

---

## Quick Start (Docker)

```bash
git clone <repo-url>
cd <repo>
git checkout dev
```

**1. Set your OpenAI API key** (optional — app works without it using mock analysis):

```bash
# backend/.env
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxx
```

**2. Run:**

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:3001/api |
| Swagger Docs | http://localhost:3001/api/docs |
| Health Check | http://localhost:3001/api/health |

---

## Manual Setup (without Docker)

### Prerequisites
- Node.js 20+
- MongoDB running locally

### Backend
```bash
cd backend
npm install
cp .env.example .env       # fill in your values
npm run start:dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Environment Variables

### `backend/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend port |
| `MONGODB_URI` | `mongodb://...` | MongoDB connection string |
| `JWT_SECRET` | `supersecretjwtkey123` | **Change in production!** |
| `JWT_EXPIRES_IN` | `7d` | Token expiry |
| `OPENAI_API_KEY` | *(empty)* | GPT-4o-mini key — leave blank for mock mode |

---

## Running Tests

```bash
# Backend unit tests
cd backend && npm test

# Backend unit tests with coverage
cd backend && npm run test:cov

# Backend e2e integration tests
cd backend && npm run test:e2e

# Frontend component tests
cd frontend && npm test
```

---

## Architecture

```
┌──────────────────────────────────────────────┐
│           React Frontend (port 3000)         │
│  TanStack Query — caching, loading, errors   │
│  Login → Interview (5 Q&A) → SSE Feedback    │
└───────────────────┬──────────────────────────┘
                    │ REST + SSE (JWT)
┌───────────────────▼──────────────────────────┐
│          NestJS Backend (port 3001)          │
│                                              │
│  ┌─────────────────────────────────────────┐ │
│  │  Rate Limiting (10/s · 100/min per IP)  │ │
│  │  HTTP Logging (method·path·status·ms)   │ │
│  │  In-Memory Cache (per-endpoint TTL)     │ │
│  └─────────────────────────────────────────┘ │
│                                              │
│  /api/auth      /api/interviews              │
│  /api/feedback  /api/health                  │
│                                              │
│  FeedbackService                             │
│    ├── OpenAI GPT-4o-mini (if key set)      │
│    └── Mock analysis (fallback)              │
└───────────────────┬──────────────────────────┘
                    │ Mongoose
┌───────────────────▼──────────────────────────┐
│            MongoDB (port 27017)              │
│  users  │  interviews  │  feedbacks          │
└──────────────────────────────────────────────┘
```

---

## API Endpoints

| Method | Path | Auth | Cache TTL | Description |
|--------|------|------|-----------|-------------|
| POST | `/api/auth/register` | — | — | Register new user |
| POST | `/api/auth/login` | — | — | Login → JWT token |
| GET | `/api/interviews/questions` | JWT | **1 hour** | Get 5 interview questions |
| POST | `/api/interviews/submit` | JWT | — | Submit answers |
| GET | `/api/interviews` | JWT | — | List user's interviews |
| GET | `/api/interviews/:id` | JWT | — | Get single interview |
| POST | `/api/feedback/generate/:id` | JWT | — | Generate AI feedback (REST) |
| GET | `/api/feedback/stream/:id` | JWT (`?token=`) | — | **SSE stream** of feedback |
| GET | `/api/feedback/:id` | JWT | **10 min** | Get saved feedback |
| GET | `/api/feedback` | JWT | **2 min** | All feedback history |
| GET | `/api/health` | — | — | Health check (MongoDB + memory) |

> Full interactive docs: **http://localhost:3001/api/docs** (Swagger UI)

---

## Key Design Decisions

### TanStack Query (Frontend)
Replaced manual `useState` + `useEffect` data fetching with TanStack Query v5:
- `useQuery` for questions, feedback, history — automatic caching and deduplication
- `useMutation` for login, register, submit — built-in pending/error states
- Query cache is seeded directly from SSE `complete` event, avoiding a redundant refetch
- React Query DevTools included in development builds

### In-Memory Caching (Backend)
Applied `@nestjs/cache-manager` with per-endpoint TTLs to reduce redundant DB queries:

| Endpoint | TTL | Reason |
|----------|-----|--------|
| `GET /api/interviews/questions` | 1 hour | Static data — never changes |
| `GET /api/feedback/:id` | 10 min | Immutable once generated |
| `GET /api/feedback` | 2 min | History list, low change frequency |

Cache is scoped per user via the request URL (which includes the user-specific path parameters). Default max: 100 items in memory.

### SSE Streaming
Feedback is streamed word-by-word via Server-Sent Events:
1. Backend calls OpenAI (or mock), receives full result
2. Each skill explanation streams token-by-token to the frontend
3. On completion, result is saved to MongoDB and sent as a `complete` event
4. SSE uses `?token=` query param for JWT auth (EventSource API does not support custom headers)
5. Falls back to REST `POST /feedback/generate` if SSE connection fails

### OpenAI Integration
- Model: `gpt-4o-mini` (fast, cheap, sufficient for interview scoring)
- Structured JSON output enforced via system prompt
- Graceful fallback to mock analysis if API key missing or call fails
- Prompt instructs model to return scores + plain-language explanations aimed at candidates

### Rate Limiting
- Short window: 10 requests / second per IP
- Long window: 100 requests / minute per IP
- Applied globally via `@nestjs/throttler`

### Production Readiness
- Structured HTTP request logging (method, path, status, latency)
- `GET /api/health` checks MongoDB connectivity and heap memory
- Docker health checks on both MongoDB and backend containers
- Frontend container waits for backend health before starting

---

## Database Schema

**users**
```
email       String (unique)
password    String (bcrypt, 10 rounds)
name        String
createdAt   Date
```

**interviews**
```
userId      ObjectId → users
qa          [{ question, answer, order }]
status      'in_progress' | 'completed'
createdAt   Date
```

**feedbacks**
```
interviewId  ObjectId → interviews (unique)
userId       ObjectId → users
scores       [{ skill, score (0-100), explanation }]
overallSummary  String
createdAt    Date
```

---

## Ethical & Data Considerations

### Privacy
- Passwords hashed with bcrypt (10 rounds) — never stored in plaintext
- JWT tokens are short-lived (7 days default, configurable)
- Interview transcripts are sent to OpenAI for analysis — **candidates should be informed**
- No data sold or shared with third parties

### Bias
- AI scoring may reflect biases in training data (language style, cultural expression)
- Scores should be treated as directional signals, not definitive verdicts
- Human review is strongly recommended before using scores in hiring decisions
- Mock fallback scoring is length-based — equally biased, included only for demo purposes

### Data Retention
- Interview transcripts stored indefinitely by default
- Production systems should implement: retention periods, right to erasure (GDPR Art. 17), data export (GDPR Art. 20)

### Transparency
- Candidates interact with an AI-led system — this should be disclosed upfront
- Scores and explanations are shown directly to the candidate for self-reflection

---

## AI Tool Usage Documentation

### Where AI (Claude) was used

| Area | Prompt used |
|------|------------|
| NestJS module scaffolding | "Generate a NestJS auth module with JWT and bcrypt" |
| MongoDB schema design | "Design a Mongoose schema for interviews with Q&A arrays" |
| SSE streaming pattern | "How to implement SSE in NestJS with Observable and Subject" |
| OpenAI system prompt | "Write a system prompt to score interview answers across 3 skills and return JSON" |
| TanStack Query patterns | "Refactor React data fetching from useEffect to TanStack Query v5" |
| Caching strategy | "Which NestJS endpoints should be cached and what TTL is appropriate" |

### Where AI output was overridden / validated
- **Removed** `LocalStrategy` from auth — unnecessary complexity for this scope
- **Rewrote** mock scoring — AI version was too simplistic; replaced with answer-length-weighted scoring
- **Added** `upsert: true` to interview submit query — AI missed this edge case
- **Restructured** SSE fallback logic — AI suggested polling; SSE with REST fallback is cleaner
- **Validated** OpenAI JSON parsing — added try/catch with mock fallback since GPT occasionally returns malformed JSON
- **Fixed** JWT query-param extraction for SSE — AI initially used header-only extraction which EventSource doesn't support
- **Scoped cache TTLs manually** — AI suggested uniform TTL; per-endpoint TTLs make more sense given data mutability

---

## Project Structure

```
interview-ai/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env                   ← copy from .env.example, add API key
│   ├── .env.example
│   ├── Dockerfile
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── main.ts            ← Swagger setup, bootstrap
│   │   ├── app.module.ts      ← CacheModule, ThrottlerModule, LoggingInterceptor
│   │   ├── auth/              ← register, login, JWT strategy
│   │   ├── interview/         ← questions (cached 1h), submit, history
│   │   ├── feedback/          ← OpenAI + mock, SSE stream, cached GET endpoints
│   │   ├── health/            ← /api/health (MongoDB + memory)
│   │   └── common/            ← JWT guard, logging interceptor, winston logger
│   └── test/
│       └── app.e2e-spec.ts    ← integration tests
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── App.tsx             ← QueryClientProvider, routing
        ├── styles.css
        ├── pages/
        │   ├── LoginPage.tsx      ← useMutation
        │   ├── RegisterPage.tsx   ← useMutation
        │   ├── InterviewPage.tsx  ← useQuery (cached) + useMutation
        │   ├── FeedbackPage.tsx   ← SSE + useQuery cache seeding
        │   └── HistoryPage.tsx    ← useQuery (cached)
        ├── components/
        │   ├── Navbar.tsx
        │   └── ScoreRing.tsx
        ├── hooks/
        │   └── useAuth.ts
        ├── services/
        │   └── api.ts             ← native fetch, no axios
        └── types/
            └── index.ts
```
