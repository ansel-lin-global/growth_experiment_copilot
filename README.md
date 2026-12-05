# Growth Experiment Copilot

> **Decisions Engineered by Causality.**

An AI copilot that helps Product Managers, marketers and analysts **design**, **analyze** and **interpret** growth experiments with statistical rigor. Describe an idea in plain language and get a structured experiment blueprint. Paste raw results and get a launch recommendation you can defend.

The statistics are deterministic Python (SciPy / statsmodels). The LLM only plans and explains, so it never makes up a p-value.

---

## Features

| | What it does |
|---|---|
| 🤖 **Agent Chat** | A chat interface that detects intent and routes to the right tool. It asks clarifying questions when inputs are missing or ambiguous (e.g. which primary metric). Supports English and Traditional Chinese. |
| 🧪 **Experiment Design** | H0/H1, primary and guardrail metrics, variants, randomization unit, traffic split, **sample size and duration** from baseline rate, MDE, α and power, and an AI-written rationale. |
| 📊 **A/B Test Analysis** | CTR, CVR and RPU comparisons with CI, p-value and relative uplift. **Sample Ratio Mismatch** check, multiple-comparison warning, and CVR × AOV × RPU trade-off notes. |
| 🔀 **Difference-in-Differences** | Causal estimate for non-randomized rollouts. Handles proportion and mean metrics with correct units (pp vs raw). CI and p-value are only reported when the variance is identifiable. |
| 📝 **AI Report** | Five sections: Summary → Interpretation → Recommendation → Risks → Next checks. Guardrails against hallucinated statistics. |

---

## Architecture

```
          ┌──────────────── frontend/ (Next.js 16, App Router) ────────────────┐
          │  /agent        /experiment-design        /analysis                 │
          └──────┬──────────────────┬─────────────────────┬────────────────────┘
                 │ POST /api/agent-chat                    │ POST /api/analyze-*
                 ▼                  │ POST /api/experiment-design
   ┌──────────────────────────┐     ▼                     ▼
   │ GrowthExperimentAgent    │   ┌─────────────────────────────────┐
   │ (intent + param          │   │ FastAPI routes (thin adapters)  │
   │  extraction via LLM)     │   └───────────────┬─────────────────┘
   └────────────┬─────────────┘                   │
                └───────────────┬─────────────────┘
                                ▼
        ┌────────────────────────────────────────────────┐
        │ services/analysis.py  — pure, deterministic    │
        │ analyze_ab_test · analyze_did · plan_sample_size│
        └───────────────┬────────────────────────────────┘
                        ▼
        stats_calculator.py · causal_analyzer.py (SciPy / statsmodels)

        ReportWriterAgent / ExperimentDesignAgent (LLM) turn computed numbers into prose
```

**Design principle:** the REST endpoints and the chat agent both go through one analysis module, `app/services/analysis.py`. **The same input always gives the same numbers**, whether it arrives as a form submission or a chat message. `tests/test_entrypoint_parity.py` enforces this.

```
growth-experiment-copilot/
├── backend/                         # FastAPI · Python 3.12 · uv
│   ├── pyproject.toml               # dependencies, pytest + ruff config
│   ├── uv.lock
│   ├── app/
│   │   ├── main.py                  # app factory, CORS, routers
│   │   ├── core/config.py           # pydantic-settings (env / .env)
│   │   ├── api/                     # HTTP adapters, one file per endpoint
│   │   ├── models/                  # Pydantic request/response schemas
│   │   └── services/
│   │       ├── analysis.py          # ★ shared deterministic analysis
│   │       ├── stats_calculator.py  # z-tests, CIs, power, SRM
│   │       ├── causal_analyzer.py   # DiD, uplift model
│   │       ├── agent_orchestrator.py      # chat: intent → tool routing
│   │       ├── agent_experiment_design.py # LLM design blueprint
│   │       └── agent_report_writer.py     # LLM report writer
│   └── tests/
├── frontend/                        # Next.js 16 · React 19 · Tailwind v4 · pnpm
│   ├── DESIGN.md                    # design system: tokens + rules (read before UI work)
│   ├── app/                         # pages: /, /agent, /experiment-design, /analysis
│   ├── components/
│   │   ├── ui.tsx                   # Button, Card, Field, Banner, PillTabs, Stat
│   │   ├── analysis/                # A/B + DiD forms, results, CI strip
│   │   └── agent/                   # chat session list
│   └── lib/
│       ├── api.ts                   # typed backend client (mirrors Pydantic models)
│       └── useChatSessions.ts       # chat sessions in localStorage
└── render.yaml                      # backend deploy (Render)
```

---

## Quick start

### Prerequisites

- [uv](https://docs.astral.sh/uv/) (`curl -LsSf https://astral.sh/uv/install.sh | sh` or `brew install uv`). uv downloads Python 3.12 for you.
- Node.js 20.9+ (`.nvmrc` pins 22) and [pnpm](https://pnpm.io/installation) (`npm install -g pnpm`)
- An OpenAI API key

### 1. Backend

```bash
cd backend
cp .env.example .env          # then set OPENAI_API_KEY
uv sync                       # creates .venv and installs locked deps (incl. dev tools)
uv run uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>
- Interactive docs: <http://localhost:8000/docs>
- Health: <http://localhost:8000/health>

### 2. Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

---

## Development

| Task | Backend (`backend/`) | Frontend (`frontend/`) |
|---|---|---|
| Install | `uv sync` | `pnpm install` |
| Run tests | `uv run pytest` | — |
| Lint | `uv run ruff check` | `pnpm lint` |
| Format | `uv run ruff format` | — |
| Type check | — | `pnpm typecheck` |
| Production build | — | `pnpm build` |
| Add a dependency | `uv add <pkg>` (`--dev` for dev-only) | `pnpm add <pkg>` (`-D` for dev-only) |
| Upgrade the lockfile | `uv lock --upgrade` | `pnpm update` |

The UI follows `frontend/DESIGN.md` (tokens live in `app/globals.css`). It's adapted from a public [DESIGN.md](https://github.com/VoltAgent/awesome-design-md) style analysis, MIT licensed. Only the style is borrowed; no third-party marks are used.

The tests don't call OpenAI: the LLM report writer is replaced with a fake. They cover the statistics, the shared analysis interface, and REST and chat parity.

---

## Configuration

Backend settings are loaded from environment variables or `backend/.env` (see `app/core/config.py`):

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | *(required)* | OpenAI API key |
| `LLM_MODEL` | `gpt-4o-mini` | Model used for all LLM calls |
| `LLM_TEMPERATURE` | `0.3` | Sampling temperature |
| `FRONTEND_URL` | `http://localhost:3000` | Extra allowed CORS origin (`localhost:3000/3001` and `*.vercel.app` are always allowed) |

Frontend:

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend base URL |

---

## API

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/agent-chat` | Chat with the agent (detects intent, then routes to a tool) |
| `POST` | `/api/experiment-design` | Experiment blueprint, sample size and duration |
| `POST` | `/api/analyze-ab-test` | A/B/n analysis: metrics, tests, SRM, AI report |
| `POST` | `/api/analyze-causal` | `mode: "did"` (Difference-in-Differences) or `mode: "uplift"` |
| `GET` | `/health` | Health check |

Full request and response schemas: <http://localhost:8000/docs>.

---

## Statistical methodology

| Analysis | Method |
|---|---|
| Sample size | Two-sample, two-sided z-test on proportions (`statsmodels` `NormalIndPower`). The MDE is relative to the baseline. Duration = n × variants / daily traffic. |
| CTR / CVR | Two-proportion z-test. Score-method CI for *treatment − control*. Warns when counts are small (< 5 events) or n < 30. |
| RPU | Normal approximation from aggregates, assuming a coefficient of variation of 1 (conservative for heavy-tailed revenue). Upload per-user data for exact inference. |
| SRM | χ² goodness-of-fit against the expected allocation (default: equal split). Flagged at p < 0.01 and shown first. |
| DiD | (T_post − T_pre) − (C_post − C_pre). For proportions, the SE combines the four binomial cell variances. For means, no CI or p-value is given, because the variance can't be identified from aggregate means. |

Sign convention everywhere: **positive = treatment better than control**.

---

## Deployment

- **Backend → Render** using `render.yaml`. The root directory is `backend/`. The build runs `uv sync --frozen --no-dev` and the start command is `uv run --no-sync uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `OPENAI_API_KEY` and `FRONTEND_URL` in the Render dashboard.
- **Frontend → Vercel.** The root directory is `frontend/`. Vercel detects pnpm from `pnpm-lock.yaml`; set `ENABLE_EXPERIMENTAL_COREPACK=1` so it uses the exact version in `packageManager`. Set `NEXT_PUBLIC_API_URL` to the Render URL (it is inlined at build time).

---

## Troubleshooting

- **The frontend can't reach the backend:** check that the backend is running on port 8000, or set `NEXT_PUBLIC_API_URL`.
- **CORS errors:** add your frontend origin with `FRONTEND_URL`.
- **OpenAI errors:** check `OPENAI_API_KEY` in `backend/.env`.
- **Port 8000 is already in use:** `uv run uvicorn app.main:app --reload --port 8001`, and point `NEXT_PUBLIC_API_URL` to the new port.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | FastAPI · Pydantic v2 · pydantic-settings · LangChain · OpenAI |
| Statistics | SciPy · statsmodels · NumPy · pandas · scikit-learn |
| Tooling | uv · Ruff · pytest · pnpm · ESLint |
| Frontend | Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · React Markdown |
| Deployment | Render (backend) · Vercel (frontend) |

---

## License

[MIT](LICENSE)
