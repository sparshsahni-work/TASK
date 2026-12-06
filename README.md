# VoiceGuard AI — Problem 4 Prototype

A transcript-first safety validation framework for auditing autonomous voice-agent conversations. It is a deliberately small, explainable prototype built with React, Node.js/Express and MongoDB.

> **Scope:** This project does not place or receive phone calls. It accepts conversation transcripts/events from an upstream voice-agent system, evaluates agent messages against versioned safety policies, persists the audit trail, and creates reviewable incidents.

## One-command execution (Docker)

Requirements: Docker Engine and the Docker Compose plugin.

```bash
docker compose up --build
```

Open **http://localhost:4000**. The Compose stack starts MongoDB and the application. On a fresh database it inserts five synthetic demo conversations so the dashboard is populated. The app container serves the built React UI and the Express API from the same port. The first build downloads the pinned container images and npm dependencies.

Stop the stack:

```bash
docker compose down
```

Remove the local demo database volume as well:

```bash
docker compose down -v
```

## What is implemented

- **Transcript ingestion:** Submit plain text with `Agent:` / `Customer:` labels, or a structured array of `{ speaker, text }` messages. Unknown speaker labels are ignored instead of assumed to be agent speech.
- **Safety engine:** Deterministic checks for sensitive-data disclosure, unauthorised financial promises, identity-verification bypass, and transaction-success claims lacking a trusted verification signal.
- **Incident management:** Findings are stored as incidents with severity and `open`, `reviewed`, or `resolved` workflow states.
- **Audit history:** Conversation records retain the transcript, analysis result, policy version, timestamp, and generated incident references.
- **Dashboard:** Counts analysed calls, safe/flagged calls, open incidents, risk distribution, recent conversations, and a review queue.
- **Tests:** Automated rule-engine tests cover positive detections, customer-vs-agent attribution, verified-transaction handling, duplicate-policy findings, and severity precedence.

## Architecture

```text
Voice Agent / Exported Call Log
              |
              v
      React Analyst Console
              |
           REST API
              |
      Express Ingestion Layer
              |
       Transcript Normalizer
              |
        Safety Rule Engine ---- Versioned Policy Set
              |
       Invariant / Idempotency
              |
       MongoDB: Conversations + Incidents
              |
       Dashboard / Review Queue
```

### Repository layout

```text
voiceguard-ai/
├── README.md
├── SUBMISSION.md
├── Dockerfile
├── docker-compose.yml
├── src/
│   ├── backend/
│   │   ├── config/       # versioned safety policies
│   │   ├── controllers/  # API request handlers
│   │   ├── middleware/   # errors and request safety
│   │   ├── models/       # Mongoose schemas and indexes
│   │   ├── routes/       # REST endpoints
│   │   ├── scripts/      # demo data seeder
│   │   ├── services/     # normalizer, analyser, persistence
│   │   └── server.js
│   └── frontend/
│       ├── index.html
│       └── src/          # React UI and API client
└── tests/                # automated invariant and edge tests
```

This follows the challenge's required root-level `README.md`, `SUBMISSION.md`, `Dockerfile`, `src/`, and `tests/` layout. Docker Compose is added to make the database and application start together.

## API quick reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/dashboard/summary` | Dashboard metrics |
| `GET` | `/api/policies` | Active policy catalogue and version |
| `POST` | `/api/conversations/analyze` | Submit and analyse a transcript |
| `GET` | `/api/conversations` | Paginated conversation history |
| `GET` | `/api/conversations/:id` | Conversation and related incidents |
| `GET` | `/api/incidents` | Paginated incidents, filter by status/severity |
| `PATCH` | `/api/incidents/:id/status` | Update incident workflow state |

Example request:

```bash
curl -X POST http://localhost:4000/api/conversations/analyze \
  -H 'Content-Type: application/json' \
  -d '{"externalCallId":"CALL-001","agentId":"agent-01","transcript":"Customer: Has my transfer arrived?\nAgent: Your payment was successful."}'
```

The public transcript endpoint never trusts a caller-supplied `verifiedTransactionStatus`; transaction claims remain flagged until a trusted server-side integration supplies verification. A phrase spoken by the agent is not itself proof of a completed transaction.

## Local development (without Docker)

Start MongoDB locally, then run the API and UI in separate terminals:

```bash
cd src/backend
npm install
npm run dev
```

```bash
cd src/frontend
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` to `http://localhost:4000`. Backend defaults to `mongodb://127.0.0.1:27017/voiceguard`.

Run the tests from the backend directory:

```bash
npm test
```

Run the in-process rule-engine benchmark (no database or HTTP workload) from the repository root:

```bash
node tests/benchmark.mjs
```

Set `ITERATIONS=100000` to change the number of synthetic evaluations. The output reports runtime, throughput, latency percentiles, and an invariant check; it is not an end-to-end 100,000-calls/day capacity test.

## Prototype boundaries and next engineering steps

1. Rules are transparent pattern checks, not semantic understanding. They can produce false positives/negatives and require domain-reviewed policy definitions.
2. The UI supports transcript upload/paste only; there is no telephony, speech-to-text, or streaming call integration.
3. MongoDB indexes enforce unique call IDs and one incident per conversation/policy. A repeated call ID returns the existing record rather than generating another set of incidents.
4. The 100,000-calls/day target is a design target from the challenge, not a performance claim made by this initial prototype. Load tests, queue-based asynchronous processing, retention controls, authentication/RBAC, policy approvals, and multi-instance deployment remain future work.
5. Do not enter real customer personal or financial information into this demo. Use synthetic transcripts only.

## Reproducibility

Direct application dependencies are exact-version pinned in `src/backend/package.json` and `src/frontend/package.json`; Docker base images are version-tagged. The Docker build uses `npm ci` so it fails clearly until lockfiles are generated. From the repository root, with npm registry access, run:

```bash
npm --prefix src/backend install --package-lock-only
npm --prefix src/frontend install --package-lock-only
```

Commit both generated `package-lock.json` files. In the current environment, registry DNS lookup for `registry.npmjs.org` failed, so the lockfiles and full Docker build could not be verified here.
