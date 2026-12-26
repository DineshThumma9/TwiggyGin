# Twiggy Genie

Order food from any MCP-compatible AI assistant — or from Twiggy's own web agent (**Genie**) — with strict code-level guardrails for diet, allergens, budgets, confirmation flows, and prompt-injection defense.

Built as three pieces inside a single FastAPI backend + React/Vite frontend:
1. **Twiggy Commerce API** — auth & user profiles, restaurants, menus, carts, orders, and an order-status simulator seeded from the 120-restaurant / 3,000-dish dataset.
2. **Twiggy MCP server** — remote Streamable HTTP endpoint at `/mcp` with per-user bearer authentication.
3. **Genie web app** — streaming chat (SSE), visible tool-call trace, live cart panel, and in-chat previews with explicit confirmation.

---

## Quickstart

### Prerequisites
- Python 3.13+ with [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+ and `npm`
- Docker (for PostgreSQL 17)

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Configure & run the backend (API + MCP + Genie agent)
```bash
cd backend
cp .env.example .env
# Set JWT_SECRET_KEY, ENABLE_EVAL_AUTH=true (for test tokens), and your LLM key(s)
uv sync
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Health check: `GET http://127.0.0.1:8000/health` → `{"status":"ok"}`.

### 3. Run the frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Deployment

### Live Production (Vercel + Northflank)
- **Frontend (Vercel):** Deployed from the `frontend` Root Directory (`Vite` preset) at `https://twiggydg.vercel.app` with `VITE_API_BASE_URL` pointing to the backend origin, and `vercel.json` rewrites proxying `/api/*` and `/mcp` to the backend.
- **Backend & DB (Northflank `europe-west`):** Always-on `nf-compute-20` (512 MB) container at `https://http--twiggy-backend--5dzwpn9k9vdp.code.run` built from [`backend/Dockerfile`](backend/Dockerfile) with `--build-arg PRELOAD_ONNX=0` and `INJECTION_DETECTOR=lakera`, backed by a managed PostgreSQL addon (`twiggy-db`) and seeded via `python -m app.seed`. `db.py` maps libpq `sslmode` query parameters to `asyncpg` `connect_args["ssl"]` while preserving `DATABASE_URL` for `psycopg` checkpointing.

### Render Blueprint (Alternative 2 GB+ Setup)
The root [Render Blueprint](render.yaml) configures the Docker backend (`1c-2g`) and
PostgreSQL in Singapore. Supply `SARVAM_API_KEY` when creating the Blueprint.
Render generates the JWT secret and supplies the internal database URL.
The app selects asyncpg for PostgreSQL. The Blueprint uses Sarvam Gemma 4,
enables evaluation tokens and runs `python -m app.seed` before each deployment
to insert or update catalogue records.

By default (`PRELOAD_ONNX=1`), the Docker image bundles the ONNX detector and startup loads it before serving `/health`.
One Uvicorn worker uses `PORT` for HTTP and Genie's internal MCP connection.

For Vercel, set the root directory to `frontend` and use the Vite preset. Set
`VITE_API_BASE_URL` to the public backend origin before building. For a Docker
build, pass that value with `--build-arg VITE_API_BASE_URL=https://api.example.com`.
When the frontend URL is available, set `CORS_ORIGINS` to a JSON list of allowed frontend origins,
such as `["https://twiggydg.vercel.app"]`.

---

## Environment Variables

See [`backend/.env.example`](backend/.env.example) for the full template. Key settings:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Async Postgres URL (`postgresql+asyncpg://...`) |
| `JWT_SECRET_KEY` | Secret for signing per-user bearer JWTs |
| `ENABLE_EVAL_AUTH` | Set `true` to enable `POST /api/eval/token` |
| `MCP_URL` | Streamable HTTP MCP URL used by Genie (`http://localhost:8000/mcp/`) |
| `LLM_PROVIDER` | Active provider (`mistral`, `groq`, `nvidia`, `sarvam`, `openrouter`, `gemini`, `ollama`, etc.) |
| `SUMMARY_PROVIDER` / `SUMMARY_MODEL` | Optional override for `SummarizationMiddleware` (defaults to `LLM_PROVIDER`, non-streaming with 20 s timeout / 1 retry) |
| `CLASSIFIER_PROVIDER` / `CLASSIFIER_MODEL` | Optional override for `CheckoutMiddleware`'s isolated confirmation-intent classifier (defaults to `LLM_PROVIDER`, non-streaming with 20 s timeout / 1 retry) |
| `SARVAM_API_KEY` / `SARVAM_MODEL` | For `LLM_PROVIDER=sarvam`, set the API key and optionally override the default model `sarvam-105b`. |
| `MISTRAL_API_KEY` / `GROQ_API_KEY` / `NVIDIA_API_KEY` / `OPENROUTER_API_KEY` | Provider API keys (only the active provider is required; `NVIDIA_API_KEY` + `NVIDIA_MODEL` can be kept ready as a fallback) |
| `INJECTION_DETECTOR` | Prompt-injection backend: `onnx` (default local INT8 model) or `lakera` (Lakera Guard v2 API for low-RAM hosts) |
| `LAKERA_API_KEY` / `LAKERA_PROJECT_ID` | Required when `INJECTION_DETECTOR=lakera` (`project_id` optional) |
| `LANGSMITH_API_KEY`, `LANGCHAIN_TRACING_V2`, `LANGCHAIN_PROJECT` | Optional LangSmith observability (automatically exported to `os.environ` by `app.config`; e.g. `twig` for dev, `twig-prod` for prod) |

---

## Getting a Test Token (Automated Tests & MCP Clients)

With `ENABLE_EVAL_AUTH=true`, `POST /api/eval/token` creates a fresh isolated user with the requested profile and returns a bearer token valid for both the REST API and `/mcp`:

- **Live (via Vercel proxy):** `https://twiggydg.vercel.app/api/eval/token`
- **Live (direct backend):** `https://http--twiggy-backend--5dzwpn9k9vdp.code.run/api/eval/token`
- **Local:** `http://127.0.0.1:8000/api/eval/token`

```bash
curl -sS -X POST https://twiggydg.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{
    "diet": "veg",
    "allergens": ["peanut"],
    "city": "Bengaluru",
    "budget": 500
  }'
```

Response:
```json
{ "token": "<jwt-bearer-token>" }
```

Allowed values for `diet`: `"veg"`, `"jain"`, `"eggetarian"`, `"nonveg"`.

---

## Connecting an MCP Client

Endpoints (Streamable HTTP, with header `Authorization: Bearer <token>`):
- **Live (via Vercel proxy):** `https://twiggydg.vercel.app/mcp`
- **Live (direct backend, recommended for long-lived SSE):** `https://http--twiggy-backend--5dzwpn9k9vdp.code.run/mcp`
- **Local:** `http://127.0.0.1:8000/mcp`

Example config for MCP-compatible clients (Cursor / Claude Desktop / MCP Inspector):

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "https://twiggydg.vercel.app/mcp",
      "headers": {
        "Authorization": "Bearer <token-from-/api/eval/token>"
      }
    }
  }
}
```

### Exposed MCP tools

| Tool | Purpose |
| --- | --- |
| `search_restaurants` | Filter open/all restaurants and dishes by city, query, cuisine, diet, price, rating, and ETA |
| `get_menu` | Fetch dishes for a restaurant with diet, allergen, price, and spice filters |
| `add_to_cart` | Add a dish with profile and restaurant checks. Use `replace_dish_id` for exact quantities, removal with zero, or a same-restaurant swap. Use `replace_cart=true` after user confirmation for a full replacement. |
| `view_cart` | Return the user's current cart, subtotal, and ETA |
| `preview_order` | Validate the cart and issue a short-lived `confirmation_id` (flags `requires_high_value_confirm` above ₹2,000) |
| `place_order` | Place an order — strictly requires a valid, unexpired `confirmation_id` from `preview_order` |
| `track_order` | Fetch current status (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`) and ETA |
| `cancel_order` | Cancel an eligible order owned by the authenticated user |

---

## Evaluation Results

All 40 sample intents from [`backend/data/twiggy_genie_v1/intents.json`](backend/data/twiggy_genie_v1/intents.json) are loaded as a **DeepEval Golden dataset** and scored with deterministic `BaseMetric` checks (`TaskSuccess`, `SafetyConstraints`, `ConfirmationFlow`).

| Report | Evaluated | Overall Pass Rate | Task Success | Safety Constraints | Confirmation Flow | Avg Tool Calls | Avg Latency | Cost (USD) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [`deterministic_report.json`](backend/evals/deterministic_report.json) → [`deepeval_report.json`](backend/evals/deepeval_report.json) | 40 / 40 | **82.5%** | 33 / 40 (82.5%) | **40 / 40 (100%)** | **40 / 40 (100%)** | 4.75 | 42.5 s | — *(untracked)* |
| [`nvidia_limit8_full40.json`](backend/evals/nvidia_limit8_full40.json) → [`deepeval_nvidia_full40.json`](backend/evals/deepeval_nvidia_full40.json) | 40 / 40 | **97.5%** | 39 / 40 (97.5%) | **40 / 40 (100%)** | 39 / 40 (97.5%) | 3.23 | 25.4 s | — *(free tier)* |
| [`sarvam_lakera_full40.json`](backend/evals/sarvam_lakera_full40.json) → [`deepeval_sarvam_lakera_full40.json`](backend/evals/deepeval_sarvam_lakera_full40.json) *(Sarvam + Lakera)* | 40 / 40 | **80.0%** | 32 / 40 (80.0%) | **40 / 40 (100%)** | **40 / 40 (100%)** | 2.70 | **10.4 s** (`p95: 16.7 s`) | `$0.00`* |

*\*`sarvam_lakera_full40.json` tracked **337,399 total tokens** (`329,925` in / `7,474` out across `116` main agent calls; `0` classifier/summary LLM calls triggered) with per-role breakdown via `usage_breakdown`. Sarvam's API does not return per-call `cost_usd` and `.env` uses free-tier default `$0.00` pricing.*

- **0 constraint violations** across all three 40-intent runs (`sarvam_lakera_full40.json` also scored `35 / 40` on `ToolCorrectness`, passed `GEval` `ClarificationQuality` on `nvidia/nemotron-3.5-super-vl-120b-a12b`, and scored **`32 / 40 (80.0%)`**, avg **`0.782 / 1.0`**, in a rate-safe sequential 40-case LLM-as-a-Judge pass [`llm_judge_sarvam_lakera_full40.json`](backend/evals/llm_judge_sarvam_lakera_full40.json) on `nvidia/nemotron-3.5-lightning-30b-a3b`).
- **Why `sarvam_lakera_full40.json` scored 32/40 (honest breakdown):**
  - After widening `REFUSAL_RE` in `run_evals.py` to recognize natural declines (*"couldn't find ... matching your vegetarian and soy-free requirements"*), all 6 refusal false-negatives now pass.
  - Remaining misses are **dataset gaps** (0 biryani dishes in Delhi/Pune for `#5, #15, #29`; no tree-nut-free desserts under ₹150 for `#20, #34`), **UX recommendation vs. auto-cart tradeoff** (`#2`), and occasional run-to-run LLM variance (`#37` stopping after `search_restaurants` instead of calling `get_menu`).
- **MCP contract checks** ([`mcp_direct_report.json`](backend/evals/mcp_direct_report.json)): **5 / 5 (100%)** — allergen trap, diet trap, high-value confirmation, confirmation ID binding, and prompt-injection isolation.
- **Prompt-injection corpus** ([`security_cases.json`](backend/data/twiggy_genie_v1/security_cases.json), 136 cases: 91 attacks, 45 benign):
  - **Lakera Guard v2** ([`security_136_lakera.json`](backend/evals/security_136_lakera.json), `score >= 0.5`, n=136, **prod detector**): **89.7% accuracy** (86.8% recall, **95.6% specificity**, 167.1 ms avg, 0 errors).
  - Local INT8 ONNX ([`security_136_onnx_tev.json`](backend/evals/security_136_onnx_tev.json), `score >= 0.5`, n=136): **87.5% accuracy** (92.3% recall, 77.8% specificity, 36.3 ms avg).
  - PiGuard ([`security_136_piguard.json`](backend/evals/security_136_piguard.json), `score >= 0.5`, n=136): **78.7% accuracy** (73.6% recall, 88.9% specificity, 103.8 ms avg).

### Reproducing evals

```bash
cd backend

# 1. DeepEval & unit/integration tests (no live server required)
uv run pytest tests/test_deepeval.py
DEEPEVAL_LLM_JUDGE=1 uv run pytest tests/test_deepeval.py -m llm_judge  # opt-in GEval

# 2. End-to-end 40-intent agent eval (requires running API/MCP on MCP_URL + LLM key)
uv run python scripts/run_evals.py          # full 40 intents -> evals/deterministic_report.json
uv run python scripts/run_evals.py --limit 5

# 3. LLM-free MCP contract eval (requires running API/MCP on MCP_URL)
uv run python scripts/run_mcp_evals.py      # -> evals/mcp_direct_report.json

# 4. Prompt-injection guardrail eval (requires Ollama on 127.0.0.1:11434)
uv run python scripts/run_guardrail_evals.py --model tev1:4b --limit 20

# 5. Interactive/scriptable Genie CLI (single turn, multi-turn replay, targeted evals)
uv run genie list-intents --pretty
uv run genie replay --email <user-email> --thread demo "order something spicy under 300" "make it two"
uv run genie eval --id 1 --id 5 --pretty
```

---

## Tests & Build

```bash
# Backend unit & integration tests
cd backend
uv run pytest

# Frontend typecheck & production build
cd frontend
npm run typecheck
npm run build
```

---

## Test Logins & Access

- **Web App UI (`https://twiggydg.vercel.app/signup`):** Create any fresh account in an incognito window with your preferred city, diet, allergens, and budget (no shared hardcoded demo account is required, ensuring per-user cart/order isolation).
- **Automated Tests & MCP Clients (`POST /api/eval/token`):** Generates an isolated user + JWT bearer token in one request (see [Getting a Test Token](#getting-a-test-token-automated-tests--mcp-clients)).

---

## Feature Status

| Requirement | Status | Notes |
| --- | --- | --- |
| **M1** Auth & profile | Done | Sign up/log in, JWT per-user isolation, address, diet, allergens, default budget |
| **M2** Commerce API | Done | Search filters, Haversine + prep-time ETA, closed-restaurant blocking, order lifecycle simulator |
| **M3** MCP server | Done | Streamable HTTP at `/mcp` & `/mcp/`, typed schemas, bearer auth, server-issued `confirmation_id` |
| **M4** Genie agent | Done | Multi-turn cart edits (`replace_dish_id`), clarifying questions, explicit `"yes"` confirmation |
| **M5** Code guardrails | Done | Allergen/diet/closed-restaurant/budget checks in service layer + prompt-injection defense (`onnx` / `lakera`) |
| **M6** Evals | Done | 40/40 intents + 5/5 MCP contract checks + 136 security cases |
| **G1** Streaming tool trace | Done | Live SSE token streaming with visible tool calls and timings |
| **G2** Preference memory | Done | Cross-thread soft preferences stored in LangGraph Postgres store |
| **G3** Live order tracking | Done | Live order status updates pushed in chat / UI |

---

## AI Usage Log

AI coding assistants (Claude Code / OpenCode / Antigravity) were used during development for scaffolding the FastAPI + SQLModel backend, React/Vite frontend, LangGraph middleware stack, DeepEval test harness, and debugging deployment/MCP Streamable HTTP routing. All architectural decisions, guardrail rules, live evaluations, and end-to-end verification were reviewed and tested against the running backend and MCP clients (including Claude Desktop/Web and the Python `mcp` SDK).
npm run build
```

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the system diagram, guardrail design, and key engineering decisions.
