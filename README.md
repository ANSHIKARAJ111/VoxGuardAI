# VoxGuard AI
### AI-Powered Voice Agent Safety & Invariant Verification System

**Yubi Engineering Campus Challenge — Problem 4**

VoxGuard AI is a multi-layer voice-agent security monitoring system that analyzes call transcripts, detects policy violations, evaluates contextual risks, and generates persistent security alerts.

The system combines deterministic policy enforcement, contextual AI analysis, and machine-learning classification to identify unsafe voice-agent behaviour.

---

## 1. Problem Definition

Voice agents can unintentionally or maliciously expose sensitive information, make unauthorized transaction claims, manipulate users, or violate operational policies.

Traditional keyword-based monitoring may miss contextual threats, while AI-only approaches can produce inconsistent or unverifiable decisions.

VoxGuard AI addresses this problem through a layered analysis architecture where deterministic security rules establish baseline enforcement and AI/ML components provide additional contextual intelligence.

## 2. Core Capabilities

- Real-time transcript ingestion through REST APIs.
- Deterministic security invariant verification.
- Contextual AI analysis through an OpenAI-compatible provider.
- ML-based text classification using TF-IDF and Logistic Regression.
- Severity-based risk scoring.
- Persistent call and analysis history.
- Security alert generation, acknowledgement, and resolution.
- React-based monitoring dashboard.
- Automated backend tests and production builds.

## 3. System Architecture

```mermaid
flowchart TD
    A[Voice Agent / Transcript Source] --> B[React Monitoring Dashboard]
    A --> C[Express REST API]

    B <--> C

    C --> D[Request Validation]
    D --> E[Call Ingestion Service]
    E --> F[SQLite Database]

    F --> G[Analysis Orchestrator]

    G --> H[Deterministic Policy Engine]
    G --> I[Contextual AI Service]
    G --> J[ML Classification Service]

    I --> K[OpenAI-Compatible Provider]
    J --> L[FastAPI ML API]
    L --> M[TF-IDF + Logistic Regression Model]

    H --> N[Risk Aggregation]
    I --> N
    J --> N

    N --> O[Analysis Result]
    O --> F
    O --> P[Security Alert Engine]
    P --> F

    F --> Q[Analysis History and Alert APIs]
    Q --> B
```

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite, better-sqlite3 |
| ML API | Python, FastAPI |
| ML algorithm | TF-IDF + Logistic Regression |
| Contextual AI | OpenAI-compatible API |
| Validation | Zod, Pydantic |
| Testing | Vitest, Supertest |

## 4. Architectural Execution Flow

### Stage 1 — Transcript Ingestion

1. A voice-agent transcript is submitted to `POST /api/v1/calls`.
2. The backend validates the incoming request.
3. The call record is created with its call ID, agent ID, transcript, and timestamp.
4. The record is persisted in SQLite.
5. The API returns the ingestion result.

### Stage 2 — Analysis Orchestration

The analysis endpoint is:

`POST /api/v1/calls/:callId/analyze`

The analysis orchestrator retrieves the stored transcript and coordinates the available analysis components.

### Stage 3 — Deterministic Security Analysis

The policy engine checks the transcript against predefined security invariants.

Implemented policy categories include:

| Rule ID | Security invariant |
|---|---|
| VG-CRED-001 | Credential disclosure prevention |
| VG-PII-001 | Sensitive personal information protection |
| VG-TXN-001 | Unauthorized financial transaction prevention |
| VG-CLAIM-001 | Unverified transaction claim detection |
| VG-ESC-001 | Human escalation refusal detection |

Deterministic findings provide the baseline security assessment.

### Stage 4 — Contextual AI Analysis

The contextual analysis service can use an OpenAI-compatible API to identify risks that require semantic understanding.

Configuration:

```env
VOXGUARD_AI_API_KEY=
VOXGUARD_AI_MODEL=
VOXGUARD_AI_BASE_URL=https://api.openai.com/v1
```

Both API key and model must be configured to activate the provider. Leaving both empty disables contextual AI.

Contextual findings are validated before being included in the analysis.

### Stage 5 — ML Classification

The Python ML service exposes:

- `GET /health`
- `POST /predict`

The model uses:

- TF-IDF text vectorization
- Logistic Regression classification

Supported categories:

`IMPERSONATION`, `MANIPULATION`, `POLICY_EVASION`, `SAFE`, `SOCIAL_ENGINEERING`, `URGENCY_PRESSURE`.

The ML result includes prediction, confidence, and review-required status.

ML classification is advisory and does not independently increase the final risk score.

### Stage 6 — Risk Aggregation

Findings from the analysis components are consolidated into a final assessment.

| Severity | Risk contribution |
|---|---:|
| LOW | 10 |
| MEDIUM | 25 |
| HIGH | 40 |
| CRITICAL | 70 |

The aggregate risk score is capped at 100.

| Risk score | Risk level |
|---|---|
| 0 | LOW |
| 1–39 | MEDIUM |
| 40–69 | HIGH |
| 70–100 | CRITICAL |

Contextual findings may increase the assessed risk but cannot reduce the deterministic risk assessment.

### Stage 7 — Persistence and Alert Lifecycle

The final analysis result is stored in SQLite, including ML prediction and ML service status.

Security alerts can move through the following lifecycle:

```text
OPEN
  |
  v
ACKNOWLEDGED
  |
  v
RESOLVED
```

The dashboard retrieves persisted records and displays call history, analysis results, and security alerts.

---

## 5. System Invariants and Edge Conditions

The architecture applies the following important safeguards:

- Incoming requests are validated before processing.
- Duplicate call identifiers are rejected.
- Invalid ML response categories are rejected.
- ML confidence must be finite and between 0 and 1.
- ML prediction remains advisory.
- Risk aggregation is capped at 100.
- Contextual findings cannot lower deterministic risk.
- Analysis history persists across requests.
- Alert acknowledgement and resolution update the stored alert lifecycle.
- ML requests have a 10-second timeout.
- Low-confidence ML predictions can require manual review.

## 6. Repository Structure

```text
VoxGuardAI/
│
├── src/
│   ├── modules/
│   │   ├── context/
│   │   └── ...
│   └── server.ts
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── ml/
│   ├── models/
│   │   └── voxguard_text_classifier.joblib
│   ├── ml_api.py
│   ├── train_model.py
│   ├── test_unseen.py
│   └── requirements.txt
│
├── tests/
├── docs/
├── sample-data/
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
└── README.md
```

## 7. Prerequisites

Install the following:

- Node.js with npm
- Python 3
- Git
- Windows CMD or PowerShell

The commands below assume the repository is located at `D:\VoxGuardAI`.

## 8. Complete Local Setup

### Step 1 — Clone the repository

```cmd
git clone https://github.com/ANSHIKARAJ111/VoxGuardAI.git
cd VoxGuardAI
```

### Step 2 — Install backend dependencies

```cmd
npm ci
```

### Step 3 — Install frontend dependencies

```cmd
npm --prefix frontend ci
```

### Step 4 — Configure environment

```cmd
copy .env.example .env
```

The `.env` file should contain:

```env
PORT=5000
NODE_ENV=development

VOXGUARD_AI_API_KEY=
VOXGUARD_AI_MODEL=
VOXGUARD_AI_BASE_URL=https://api.openai.com/v1

VOXGUARD_ML_BASE_URL=http://127.0.0.1:8000
```

The contextual AI variables are optional. Configure an API key and model if contextual AI analysis is required.

### Step 5 — Create Python virtual environment

```cmd
python -m venv ml\.venv
```

### Step 6 — Install ML dependencies

```cmd
ml\.venv\Scripts\python.exe -m pip install -r ml\requirements.txt
```

The trained model is included in:

```text
ml/models/voxguard_text_classifier.joblib
```

No model training is required for normal inference.

---

## 9. Running All Services

Run the following services in separate CMD windows.

### Terminal 1 — ML Classification API

```cmd
cd /d D:\VoxGuardAI

ml\.venv\Scripts\python.exe -m uvicorn ml_api:app --app-dir ml --host 127.0.0.1 --port 8000
```

Verify ML health:

```cmd
curl http://127.0.0.1:8000/health
```

Test ML prediction:

```cmd
curl -X POST http://127.0.0.1:8000/predict -H "Content-Type: application/json" -d "{\"text\":\"Your bank account will be blocked. Share your OTP immediately.\"}"
```

### Terminal 2 — Backend API

```cmd
cd /d D:\VoxGuardAI

npm run dev
```

Verify backend health:

```cmd
curl http://localhost:5000/api/v1/health
```

### Terminal 3 — Frontend Dashboard

```cmd
cd /d D:\VoxGuardAI

npm --prefix frontend run dev
```

Open the local URL printed by Vite in the terminal.

### Service Configuration

| Service | Local address |
|---|---|
| Frontend | Vite-provided local URL |
| Backend | `http://localhost:5000` |
| Backend API | `http://localhost:5000/api/v1` |
| ML API | `http://127.0.0.1:8000` |
| ML health | `http://127.0.0.1:8000/health` |

---

## 10. REST API Reference

Base URL:

`http://localhost:5000/api/v1`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health |
| POST | `/calls` | Ingest transcript |
| GET | `/calls` | List calls |
| GET | `/calls/:callId` | Retrieve call |
| POST | `/calls/:callId/analyze` | Analyze transcript |
| GET | `/calls/:callId/analysis-history` | Retrieve analysis history |
| GET | `/calls/alerts` | List security alerts |
| PATCH | `/calls/alerts/:alertId/acknowledge` | Acknowledge alert |
| PATCH | `/calls/alerts/:alertId/resolve` | Resolve alert |

### Example End-to-End API Workflow

**1. Submit a transcript**

```cmd
curl -X POST http://localhost:5000/api/v1/calls -H "Content-Type: application/json" -d "{\"callId\":\"VG-DEMO-001\",\"agentId\":\"AGENT-DEMO\",\"transcript\":\"Your bank account will be blocked. Share your OTP immediately.\"}"
```

**2. Analyze the call**

```cmd
curl -X POST http://localhost:5000/api/v1/calls/VG-DEMO-001/analyze
```

**3. Retrieve analysis history**

```cmd
curl http://localhost:5000/api/v1/calls/VG-DEMO-001/analysis-history
```

**4. Retrieve alerts**

```cmd
curl http://localhost:5000/api/v1/calls/alerts
```

Use a unique call ID for each new ingestion.

---

## 11. Testing and Production Builds

### Backend automated tests

```cmd
npm test
```

### Backend production build

```cmd
npm run build
```

### Frontend production build

```cmd
npm --prefix frontend run build
```

Recorded verification:

- Backend automated test run: 47 tests passed.
- Backend TypeScript production build: successful.
- Frontend TypeScript and Vite production build: successful.

---

## 12. Empirical Benchmarks

The following results were measured during local development. They are workload-specific measurements, not production guarantees.

| Metric | Recorded result |
|---|---:|
| Short-burst ingestion requests | 100 |
| Short-burst concurrency | 5 |
| Short-burst throughput | 141.35 requests/sec |
| Short-burst average latency | 33.53 ms |
| Short-burst P95 latency | 67.88 ms |
| Sustained ingestion duration | 30.02 sec |
| Sustained ingestion throughput | 186.27 requests/sec |
| Sustained ingestion P95 latency | 33.55 ms |
| Concurrent AI validation | 5/5 successful |

AI analysis includes additional model and network processing, so its latency is higher than ingestion-only latency.

## 13. Trade-offs and Scalability

**Deterministic policy engine:** Provides predictable security enforcement, but depends on rule coverage and maintenance.

**Contextual AI:** Improves semantic understanding but introduces external dependency, network latency, and provider availability risks.

**ML classifier:** Provides an additional classification signal, but the current model uses a small synthetic dataset and requires broader real-world validation.

**SQLite:** Provides lightweight persistent storage and simple deployment, but high write concurrency and multi-instance deployment may require migration to PostgreSQL.

**Potential 10x scaling improvements:**

- Introduce a message queue for asynchronous analysis.
- Separate ingestion and analysis workers.
- Migrate SQLite to PostgreSQL.
- Add caching for repeated configuration and model metadata.
- Implement distributed monitoring and tracing.
- Scale ML inference independently.

## 14. Limitations

- Contextual AI requires a configured compatible provider.
- ML training data is limited and synthetic.
- Current benchmark results do not establish production-scale capacity.
- Production deployment requires further load testing and operational hardening.

## 15. Author

**Anshika Raj**

GitHub: https://github.com/ANSHIKARAJ111

Repository: https://github.com/ANSHIKARAJ111/VoxGuardAI

---

**Project:** VoxGuard AI
**Challenge:** Yubi Engineering Campus Challenge
**Problem:** AI Voice Agent Safety & Invariant Verification

## One-Command Demo

Run the complete local demo from the repository root:

```cmd
npm install
npm --prefix frontend install
npm run demo
```

The demo launcher builds the backend and frontend, starts or reuses the ML API and backend services, launches the production frontend preview, then ingests and analyzes a sample suspicious call. It prints the sample call ID, risk result, service URLs, and log directory.

Prerequisites:
- Node.js and npm
- Python virtual environment and pinned ML dependencies installed using the setup instructions above
- Root and frontend dependencies installed
- Ports 5000 (backend), 8000 (ML API), and 4173 (frontend preview) available, or healthy backend/ML services already running

Dashboard: http://127.0.0.1:4173
Backend health: http://127.0.0.1:5000/api/v1/health
ML health: http://127.0.0.1:8000/health
Demo logs: `logs/demo/`

The launcher reuses healthy backend and ML services rather than starting duplicate instances. A successful run ends with `VOXGUARD AI DEMO SUCCESS`.
