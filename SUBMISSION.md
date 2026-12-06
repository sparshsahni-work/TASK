# Problem 4 — AI Voice Agent Safety & Invariant Verification

**Candidate Name:** Sparsh Sahni  
**Institution & Roll Identifier:** VIT Bhopal University 23BCE10778  
**GitHub Repository Link:** https://github.com/sparshsahni-work/TASK
**Target Commit Hash:** 85b6eb7f9f93620dabf645fec7fca2667043db92

## 1. Problem Definition

Build a validation framework that audits autonomous voice-agent conversations for policy violations and safety breaches. This prototype is transcript-first: it receives exported conversation messages, evaluates agent output, records findings, and makes them available for review. It does not implement telephony or the voice agent itself.

## 2. Solution Approach with usecase

1. An operator submits a call transcript and agent identifier.
2. The API normalizes speaker labels and evaluates agent messages against the active policy version.
3. Findings are stored with evidence, severity, policy ID, and message index.
4. An incident is created for each matched policy per conversation.
5. Reviewers inspect conversations and move incidents through open, reviewed, and resolved states.

Deterministic rules were chosen for explainability, reproducibility, and a dependency-free baseline. This trades semantic coverage for predictable behaviour; contextual model evaluation is a future extension.

## 3. User Interface Design

The React console provides an overview dashboard, transcript analysis form, searchable conversation history, incident review queue, conversation detail drawer, and read-only policy catalogue.

## 4. System Architecture & Technical Approach

React/Vite communicates over REST with Node.js/Express. Mongoose persists conversations and incidents in MongoDB. The analyser normalizes text and applies versioned regular-expression policy predicates to agent messages. MongoDB indexes support call lookup, chronological history, and incident workflow queries. Docker Compose runs the application with MongoDB; the application container serves both the built React assets and API.

## 5. Invariants, Concurrency & Edge Conditions

- A unique index on `externalCallId` prevents duplicate conversation records for the same call ID.
- A unique compound index on `(conversationId, policyId)` plus upsert-based incident creation prevents duplicate incidents for a policy within one conversation.
- Customer messages are not treated as agent behaviour by the rule engine.
- A transaction-success statement is flagged unless an explicit trusted verification signal is supplied.
- Repeated matches for one policy in a conversation collapse to one incident.
- Empty transcripts and oversized individual messages are rejected.
- Tests cover rule detections, speaker attribution, verification handling, duplicate-policy findings, and severity precedence.

## 6. Empirical Benchmarks & Performance Metrics

**Rule-engine microbenchmark (not end-to-end capacity):** 10,000 synthetic transcript evaluations; recorded run 67.38 ms total; 148,418.6 evaluations/s; p50 0.0025 ms, p95 0.0063 ms, p99 0.0166 ms. Environment: Node v26.14.0, win32-x64, Intel64 Family 6 Model 154 Stepping 4; process memory and MongoDB version not applicable because this benchmark calls the in-process safety engine only. Each iteration asserted exactly one `IDENTITY_BYPASS` finding. Reproduce with `node tests/benchmark.mjs`; timings vary with machine load and runtime warmup. Docker was unavailable and no MongoDB-backed or HTTP load benchmark was run, so the 100,000-calls/day target is not established.

## 7. Trade-Off Analysis & Scalability Limits

The modular monolith and synchronous analysis path reduce prototype complexity and simplify local evaluation. At 10× workload, transcript parsing and MongoDB writes are likely bottlenecks; the next design step is a durable queue, horizontally scaled stateless workers, bounded batch ingestion, explicit backpressure, and partition/retention strategy. The 100,000-calls/day target has not yet been load-tested by this prototype.

## 8. AI Assistance Audit Log (Mandatory)

Tools used: OpenAI Codex.  
Flawed AI-generated suggestion and correction: An early UI helper text stated that unlabeled transcript lines were treated as agent messages. Review against the safety invariant showed this could attribute customer or system content to the agent. The normalizer was corrected to require known `Agent`/`Assistant` or `Customer`/`User` labels and ignore unknown speakers; a regression test now verifies that unknown speakers produce no findings.

## Finalization Checklist

- Generate and commit npm lockfiles using the commands in `README.md`.
- Run `docker compose up --build`, exercise transcript analysis and incident review, and record observed results.
- Run a load benchmark and enter measured metrics in Section 6.
