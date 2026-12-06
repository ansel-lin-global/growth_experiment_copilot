# Growth Experiment Copilot

An AI copilot that designs, analyzes and interprets growth experiments. Describe an idea in plain language and get an experiment blueprint with the sample size it needs; paste raw A/B results or a pre/post rollout and get a launch recommendation backed by numbers the LLM did not write.

**Input:** a conversation or a form: an experiment idea, per-variant counts, or group × period outcomes.
**Output:** a blueprint or an analysis report, for example:

```text
plan:  baseline CVR 4%, MDE +10% relative -> 39,472 users per variant, 16 days at 5,000 users/day
treatment vs control CVR: +0.0068 abs, +17.0% rel, 95% CI [+0.0012, +0.0125], p=0.0183, significant=True
**treatment**: CVR up +17.0%, AOV down -6.0%, RPU up +10.0%
```

**Stack:** Python 3.12, FastAPI, SciPy, statsmodels, LangChain + OpenAI, Next.js 16, React 19, Tailwind v4, uv, pnpm, ruff, pytest.

## Highlights

- **The LLM never computes a statistic.** Sample size, tests, confidence intervals and SRM are deterministic SciPy / statsmodels code. The LLM extracts intent and parameters from the conversation and writes the report from numbers it is handed, so it cannot make up a p-value.
- **One analysis path for every entry point.** REST endpoints and the chat agent both call `services/analysis.py`, so the same input gives the same numbers whether it arrives as a form or a chat message. `tests/test_entrypoint_parity.py` enforces it.
- **Sample Ratio Mismatch comes first.** The allocation is tested against the expected split (χ², flagged at p < 0.01) and shown before any effect, because a broken randomization invalidates everything after it.
- **DiD reports uncertainty only when it is identifiable.** For proportions the SE combines the four binomial cell variances. For means from aggregates the variance cannot be recovered, so no CI or p-value is given rather than an invented one.
- **Conservative where the data is thin.** Revenue per user from aggregates assumes a coefficient of variation of 1, which overstates the variance of typical revenue; small counts and multiple comparisons add warnings to the result.

Methodology and sign conventions are in [`docs/reference.md`](docs/reference.md).

## Architecture

```text
frontend/ (Next.js)   /agent        /experiment-design        /analysis
                         │                  │                      │
backend/ (FastAPI)  agent-chat       experiment-design      analyze-ab-test / analyze-causal
                         │                  │                      │
                  GrowthExperimentAgent     └──────────┬───────────┘
                  (intent + parameters)                ▼
                         └──────────────►  services/analysis.py   (pure, deterministic)
                                                       │
                                     stats_calculator.py · causal_analyzer.py
                                                       │
                          ExperimentDesignAgent / ReportWriterAgent (LLM) turn numbers into prose
```

| Module | Responsibility |
|---|---|
| `api/` | HTTP adapters, one file per endpoint |
| `models/` | Pydantic request and response schemas |
| `services/analysis.py` | `analyze_ab_test`, `analyze_did`, `plan_sample_size`: the shared deterministic entry point |
| `services/stats_calculator.py` | Proportion z-tests, CIs, power and sample size, SRM |
| `services/causal_analyzer.py` | Difference-in-Differences, uplift model |
| `services/agent_orchestrator.py` | Chat: intent detection, clarifying questions, tool routing |
| `services/agent_experiment_design.py` | LLM-written design blueprint around the computed sample size |
| `services/agent_report_writer.py` | LLM report: Summary, Interpretation, Recommendation, Risks, Next checks |

## Quick start

Requires [uv](https://docs.astral.sh/uv/), Node.js 20.9+ with [pnpm](https://pnpm.io/installation), and an OpenAI API key for the chat, design and report features. The statistics run without one.

```bash
# backend
cd backend
cp .env.example .env     # set OPENAI_API_KEY
uv sync
uv run uvicorn app.main:app --reload --port 8000    # docs at http://localhost:8000/docs

# frontend, in a second terminal
cd frontend
pnpm install
pnpm dev                 # http://localhost:3000
```

Configuration, API, deployment and troubleshooting: [`docs/reference.md`](docs/reference.md).

## Demo

Real output of the deterministic layer, no API key needed. From `backend/`:

```bash
uv run python demo.py
```

```text
plan: baseline CVR 4%, MDE +10% relative -> 39,472 users per variant, 16 days at 5,000 users/day
treatment vs control CVR: +0.0068 abs, +17.0% rel, 95% CI [+0.0012, +0.0125], p=0.0183, significant=True
**treatment**: CVR up +17.0%, AOV down -6.0%, RPU up +10.0%

SRM check, 10,000 vs 9,000 users: has_srm=True, p=4.02e-13

DiD proportion: estimate=+0.0180, 95% CI [+0.0009, +0.0351], p=0.0390
DiD mean:       estimate=+1.2000, ci_lower=None, ci_upper=None, p_value=None
```

The skewed allocation is flagged before any effect is read, and the DiD on aggregate means returns no interval instead of an invented one.

## Engineering

- **Tests.** `uv run pytest` runs 26 tests over the statistics, the shared analysis interface, and REST-versus-chat parity. They never call OpenAI; the report writer is replaced with a fake.
- **Lint and types.** `uv run ruff check` and `uv run ruff format` for the backend; `pnpm lint`, `pnpm typecheck` and `pnpm build` for the frontend.
- **CI.** GitHub Actions runs backend lint, format check, tests and `demo.py`, and frontend lint, typecheck and build on every push to `main` and every pull request.
- **Reproducible installs.** `uv.lock` and `pnpm-lock.yaml` pin dependencies; `.python-version` and `.nvmrc` pin the runtimes.
- **UI.** Styled from [`frontend/DESIGN.md`](frontend/DESIGN.md), adapted from a public MIT-licensed [DESIGN.md](https://github.com/VoltAgent/awesome-design-md) style analysis. Only the style is borrowed; no third-party marks are used.

## Project layout

```text
backend/app/        api/ (routes), models/ (schemas), services/ (analysis, stats, agents), core/config.py
backend/demo.py       deterministic analysis demo (no API key)
backend/tests/      statistics, analysis interface, entry-point parity
frontend/app/       pages: /, /agent, /experiment-design, /analysis
frontend/components/  ui.tsx primitives, analysis forms and results, chat session list
frontend/lib/       typed API client, chat sessions in localStorage
docs/reference.md   configuration, API, methodology, deployment, troubleshooting
render.yaml         backend deploy (Render); the frontend deploys to Vercel
```

## Scope

Not included: authentication, a database (chat sessions live in the browser's localStorage), per-user data upload for exact revenue inference, sequential testing or other early-stopping rules, and multiple-testing correction beyond a warning. Every LLM feature needs an OpenAI key; the deterministic analysis does not.

## License

[MIT](LICENSE)
