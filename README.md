# SpeakRate

AI-assisted speaking coach that streams microphone audio to OpenAI Realtime for live nudges, runs Azure Speech pronunciation assessment, and orchestrates rubric scoring workflows with Mastra. The stack ships with a Next.js 14 PWA frontend, Express/Prisma backend, and AWS App Runner ready Dockerfiles.

## Features
- **Practice flow**: pick category, rubric, and locale; WebRTC mic streaming with live coach data channel; audio level meter and timer.
- **Results dashboard**: transcript with filler highlighting, Azure pronunciation metrics, computed speech features (WPM, fillers/min, pause ratio, sentence variance), rubric subscores, weighted final score, and action items.
- **Mastra orchestration**: deterministic post-session workflow fetches analytics, computes features, calls scoring agent, persists scores, and updates user memory.
- **Session history**: persisted sessions with category, rubric version, score, and deep link to results.
- **Mocks-first dev**: toggle `USE_MOCK_LLM` and `USE_MOCK_AZURE` for offline development while keeping production endpoints ready.

## Tech Stack
- Frontend: Next.js 14 (App Router), TypeScript, Tailwind, shadcn-inspired UI primitives, React Query, Playwright.
- Backend: Node 20, Express, Prisma, PostgreSQL (SQLite in dev), OpenAI Realtime bridge, Azure Speech integration, Mastra-inspired workflow layer.
- Storage & Infra: S3 signed uploads (mocked locally), AWS App Runner Dockerfiles, GitHub Actions CI.

## Getting Started

### Prerequisites
- Node.js 20 (corepack-managed pnpm)
- SQLite (for local development) or PostgreSQL connection string
- Optional: Azure Speech key & region, OpenAI API key, AWS credentials for S3/App Runner deployment

### Installation
```bash
pnpm install
pnpm exec prisma db push --skip-generate
pnpm --filter @speeech/scripts seed
```

### Environment Variables
Create an `.env` file in both `server` and `app` (or at repo root for shared use) with:
```
OPENAI_API_KEY=sk-...
OPENAI_REALTIME_MODEL=gpt-4o-realtime-preview
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
AWS_REGION=us-east-1
S3_BUCKET=
S3_PUBLIC_BASE_URL=
TURN_URLS=
TURN_USERNAME=
TURN_CREDENTIAL=
DATABASE_PROVIDER=sqlite
DATABASE_URL=file:./prisma/dev.db
NEXT_PUBLIC_APP_NAME=SpeakRate
USE_MOCK_AZURE=true
USE_MOCK_LLM=true
MASTRA_TRACING_ENABLED=true
MODEL_VERSION_HASH=gpt4o-realtime-preview@2025-10-01
DATA_RETENTION_DAYS=30
```
- Keep `USE_MOCK_*` true for local dev to avoid external calls.
- When deploying, switch `DATABASE_PROVIDER` to `postgresql` and supply a managed Postgres connection string.

### Running Locally
```bash
pnpm dev
```
This launches:
- Next.js at `http://localhost:3000`
- Express API at `http://localhost:4000`

For production build:
```bash
pnpm build
pnpm --filter @speeech/app start & pnpm --filter @speeech/server start
```

### Tests & Quality
```bash
pnpm lint            # ESLint across workspaces
pnpm typecheck       # TypeScript type checks
pnpm test            # Vitest unit suite
pnpm evals           # Mastra evaluation goldens
pnpm test:e2e        # Playwright happy-path (uses mock services)
```
CI (`.github/workflows/ci.yml`) covers the same matrix.

### Database & Seeding
- Prisma schema (`prisma/schema.prisma`) models users, sessions, recordings, analytics, scores, rubrics, topics, and eval runs.
- `pnpm --filter @speeech/scripts seed` seeds categories, two rubrics, 20+ topics (EN/JA), and rubric goldens.
- Azure/AWS/OpenAI mocks keep tests fast; disable mocks to hit real services.

## Deployment
- Dockerfiles under `docker/` target AWS App Runner (`Dockerfile.api`, `Dockerfile.web`).
- Push images to ECR, then create App Runner services pointing to the respective images.
- Provision infrastructure: S3 bucket with SSE, Secrets Manager entries for keys, PostgreSQL DB, and health checks (`/healthz`).
- Configure environment variables per service (API vs Web) and point the frontend to the API base URL.

## TODO / Future Work
- Integrate real authentication & session management.
- Implement billing/quotas and rate limiting.
- Add observability exports to a vendor (Honeycomb/Grafana) using Mastra trace IDs.
- Harden Azure realtime streaming mode and S3 antivirus pipeline.
- Expand Playwright coverage with full mock WebRTC + scoring assertions.

Enjoy practicing! 🎤
