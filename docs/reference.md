# Reference

Configuration, API, statistical methodology, deployment and troubleshooting for Growth Experiment Copilot. The main [README](../README.md) covers what the project does and how to run it.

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

## API

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/agent-chat` | Chat with the agent (detects intent, then routes to a tool) |
| `POST` | `/api/experiment-design` | Experiment blueprint, sample size and duration |
| `POST` | `/api/analyze-ab-test` | A/B/n analysis: metrics, tests, SRM, AI report |
| `POST` | `/api/analyze-causal` | `mode: "did"` (Difference-in-Differences) or `mode: "uplift"` |
| `GET` | `/health` | Health check |

Full request and response schemas: <http://localhost:8000/docs> while the backend is running.

## Statistical methodology

| Analysis | Method |
|---|---|
| Sample size | Two-sample, two-sided z-test on proportions (`statsmodels` `NormalIndPower`). The MDE is relative to the baseline. Duration = n × variants / daily traffic. |
| CTR / CVR | Two-proportion z-test. Score-method CI for *treatment − control*. Warns when counts are small (< 5 events) or n < 30. |
| RPU | Normal approximation from aggregates, assuming a coefficient of variation of 1 (conservative for heavy-tailed revenue). Upload per-user data for exact inference. |
| SRM | χ² goodness-of-fit against the expected allocation (default: equal split). Flagged at p < 0.01 and shown first. |
| DiD | (T_post − T_pre) − (C_post − C_pre). For proportions, the SE combines the four binomial cell variances. For means, no CI or p-value is given, because the variance can't be identified from aggregate means. |

Sign convention everywhere: **positive = treatment better than control**.

## Deployment

- **Backend → Render** using `render.yaml`. The root directory is `backend/`. The build runs `uv sync --frozen --no-dev` and the start command is `uv run --no-sync uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `OPENAI_API_KEY` and `FRONTEND_URL` in the Render dashboard.
- **Frontend → Vercel.** The root directory is `frontend/`. Vercel detects pnpm from `pnpm-lock.yaml`; set `ENABLE_EXPERIMENTAL_COREPACK=1` so it uses the exact version in `packageManager`. Set `NEXT_PUBLIC_API_URL` to the Render URL (it is inlined at build time).

## Troubleshooting

- **The frontend can't reach the backend:** check that the backend is running on port 8000, or set `NEXT_PUBLIC_API_URL`.
- **CORS errors:** add your frontend origin with `FRONTEND_URL`.
- **OpenAI errors:** check `OPENAI_API_KEY` in `backend/.env`.
- **Port 8000 is already in use:** `uv run uvicorn app.main:app --reload --port 8001`, and point `NEXT_PUBLIC_API_URL` to the new port.
