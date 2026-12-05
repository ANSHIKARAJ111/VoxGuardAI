# Submission: Problem 4 â€“ AI Voice Agent Safety & Invariant Verification

**Candidate Name:** Anshika Raj
**Institution & Roll Identifier:** VIT University, Vellore | 23BCI0100
**GitHub Repository:** https://github.com/ANSHIKARAJ111/VoxGuardAI
**Target Commit SHA (implementation baseline):** 5bed80c

## 1. Problem Definition

Voice agents can be manipulated into disclosing sensitive information, bypassing policies, or making unsafe transaction-related claims. VoxGuard AI evaluates call transcripts using deterministic security rules, an ML text classifier, and optional contextual AI analysis. It assigns risk, preserves evidence, and supports alert review.

## 2. Solution Approach

A representative use case is a caller pressuring an agent to reveal an OTP by threatening immediate account suspension. The system accepts the transcript with call and agent metadata, validates and stores the call, executes deterministic checks, obtains an ML classification, and optionally runs contextual analysis. The analysis orchestrator combines findings without allowing contextual output to reduce deterministic risk. It stores the result and creates an alert when required. Reviewers can inspect the call, analysis history, and alert lifecycle in the dashboard.

## 3. UI Design

The React dashboard presents call records, risk summaries, risk levels, analysis history, ML status, and alert-management actions. It supports reviewing detected evidence and following an alert through acknowledgement and resolution.

## 4. System Architecture & Technical Approach

The frontend uses React, TypeScript, and Vite. The backend uses Node.js, Express, and TypeScript, with SQLite persistence. A separate Python FastAPI service serves the trained text-classification model. The backend exposes versioned REST endpoints for health, call ingestion, analysis, call history, and alert operations. Contextual AI is optional and configured through environment variables.

The risk engine uses bounded scores from 0 to 100. The configured severity contributions are LOW 10, MEDIUM 25, HIGH 40, and CRITICAL 70; the aggregate is capped at 100. Risk bands are LOW at 0, MEDIUM below 40, HIGH below 70, and CRITICAL at 70 or above. The ML pipeline uses TF-IDF features with Logistic Regression and classifies six categories.

## 5. Invariants, Concurrency & Edge Conditions

Risk scores remain within 0â€“100. Contextual AI cannot lower deterministic risk. Findings are validated for supported category, severity, confidence, and evidence; uncertain findings can be routed for review. Duplicate call identifiers are rejected, and alert transitions preserve the associated call and evidence. Tests cover safe and adversarial transcripts, duplicate identifiers, concurrent requests, ML persistence, alert lifecycle, invalid evidence, and benign contextual findings.

## 6. Empirical Benchmarks & Performance Metrics

Measured locally on a Windows development environment using Node.js 24.19.0, TypeScript backend, SQLite, and the Python ML service; contextual AI was optional and local when enabled.

- Burst API test: 100/100 successful requests at concurrency 5; 141.35 requests/second; average 33.53 ms; P95 67.88 ms.
- Sustained API test: 5,592 successful requests over 30.02 seconds; 186.27 requests/second; average 26.80 ms; P95 33.55 ms.
- Concurrent analysis check: 5/5 completed; three safe cases were LOW and two OTP-pressure cases were CRITICAL.
- Sequential full-pipeline check: 3/3 completed; average 9,986.84 ms.
- ML holdout evaluation: 86.67% accuracy and 0.85 macro-F1.

These are local measurements, not production guarantees. The training/evaluation corpus is small (180 synthetic examples); SAFE recall was 0.38. API throughput tests measure ingestion/API handling, not equivalent end-to-end contextual-AI throughput. The sequential full-pipeline result is based on three samples.

## 7. Trade-off Analysis & Scalability Limits

SQLite keeps local deployment simple but may become a write-contention bottleneck at 10Ã— traffic; move to PostgreSQL with connection pooling and suitable indexing/partitioning. Synchronous contextual inference increases latency; use queued workers and bounded timeouts. Scale ML inference with separate model-serving replicas, and cache stable policy metadata or batch requests where appropriate. The current synthetic dataset limits generalization and requires broader, representative, independently labelled evaluation before production use.

## 8. AI Assistance Audit Log

ChatGPT (OpenAI) was used during development for architecture planning, implementation guidance, API design, ML integration, debugging, test development, benchmark interpretation, and documentation. Ollama with Qwen2.5:3b was used as an optional runtime contextual-analysis model. Visual Studio Code was used as the development editor.

One flawed assumption identified during testing was that every contextual finding represented a safety violation. A benign greeting could be labelled `OTHER` by the contextual model and incorrectly influence the call's safety outcome. The issue was traced to treating any contextual finding as a violation. The logic was corrected so `OTHER` does not independently create a safety violation, and regression tests were added for benign contextual findings.
