# Twiggy Genie

Food ordering through **any MCP-compatible AI assistant** (Claude, Cursor, MCP Inspector) or **Twiggy's own chat agent (Genie)** — with diet, allergen, budget, confirmation, and prompt-injection guardrails enforced in code.

**Live:** [`twiggydg.vercel.app`](https://twiggydg.vercel.app) · **MCP:** `https://twiggydg.vercel.app/mcp` · **Eval Token:** `POST https://twiggydg.vercel.app/api/eval/token` · **OpenAPI:** [`/docs`](https://http--twiggy-backend--5dzwpn9k9vdp.code.run/docs) ([`/openapi.json`](https://http--twiggy-backend--5dzwpn9k9vdp.code.run/openapi.json))

**Docs:** [ARCHITECTURE.md](ARCHITECTURE.md) · [EVALUATION.md](EVALUATION.md) · [Eval Reports Index](backend/evals/README.md) · [`.env.example`](backend/.env.example)

```mermaid
flowchart LR
  User["User / Claude / Cursor"] -->|"Streamable HTTP /mcp"| MCP["Twiggy MCP Server"]
  Web["Genie Web App (Vercel)"] -->|"SSE /api/chat/stream"| Agent["Genie Agent (LangGraph)"]
  Agent -->|"Bearer JWT"| MCP
  MCP --> API["Shared Service Layer + Guardrails"]
  API --> DB["PostgreSQL 17"]
```

---

## Setup

### Option 1: Docker Compose (fastest)
```bash
cp backend/.env.example backend/.env   # set JWT_SECRET_KEY + one LLM API key
docker compose up -d --build
```
- Frontend: `http://localhost:5173` (proxies `/api`, `/mcp`, and `/health` to backend)
- Backend & MCP: `http://127.0.0.1:8000` (`GET /health` → `{"status":"ok"}`)
- OpenAPI docs: `http://127.0.0.1:8000/docs`

### Option 2: Backend & Frontend separately
```bash
# 1. Postgres
docker compose up -d postgres

# 2. Backend (API + MCP + Genie)
cd backend
cp .env.example .env   # uncomment DATABASE_URL for local non-Docker runs
uv sync
uv run python -m app.seed
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000

# 3. Frontend
cd ../frontend
npm install
npm run dev   # http://localhost:5173
```

### Option 3: Linux + Herdr
If you're on Linux with [`herdr`](https://github.com/herdr) and `jq` installed, one script boots Postgres and opens a 3-pane workspace (`backend` | `frontend` / `postgres`):
```bash
./scripts/dev.sh
```

---

## Environment Variables (`.env.example`)

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env`. Docker Compose wires `DATABASE_URL`, `MCP_URL`, `CORS_ORIGINS`, and the frontend proxy automatically — no `frontend/.env` is needed.

### Required
| Variable | Purpose |
| --- | --- |
| `JWT_SECRET_KEY` | Secret for signing per-user bearer JWTs |
| `LLM_PROVIDER` | Active provider (`sarvam`, `nvidia`, `groq`, `mistral`, `openrouter`, `gemini`, `ollama`, `cerebras`, `huggingface`, `cloudflare`) |
| Active provider key | e.g. `SARVAM_API_KEY`, `NVIDIA_API_KEY`, `GROQ_API_KEY`, etc. |

### Optional
| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | wired in Compose | Async Postgres URL (needed only when running backend outside Docker) |
| `ENABLE_EVAL_AUTH` | `false` | Set `true` to enable `POST /api/eval/token` |
| `MCP_URL` | wired in Compose | Streamable HTTP MCP URL used internally by Genie (`http://localhost:8000/mcp/` outside Docker) |
| `LLM_MODEL` | provider default | Override main agent model |
| `SUMMARY_PROVIDER` / `SUMMARY_MODEL` | `LLM_PROVIDER` | Override `SummarizationMiddleware` helper model |
| `CLASSIFIER_PROVIDER` / `CLASSIFIER_MODEL` | `LLM_PROVIDER` | Override `CheckoutMiddleware` confirmation classifier |
| `LLM_MAX_TOKENS` / `LLM_TIMEOUT` | `2048` / `60` | Response token cap and timeout (seconds) |
| `LLM_INPUT_COST_PER_MILLION` / `LLM_OUTPUT_COST_PER_MILLION` | `0` / `0` | Pricing used when provider omits `cost_usd` |
| `INJECTION_DETECTOR` | `onnx` | `onnx` (local INT8 model) or `lakera` (Lakera Guard v2, used in prod) |
| `LAKERA_API_KEY` / `LAKERA_PROJECT_ID` | — | Required when `INJECTION_DETECTOR=lakera` |
| `LANGSMITH_API_KEY` / `LANGCHAIN_TRACING_V2` / `LANGCHAIN_PROJECT` | — | Optional LangSmith observability |

---

## Test Logins & MCP Access

### Web App Login
| Email | Password |
| --- | --- |
| `test@gmail.com` | `test1234` |

*(You can also register a fresh account at [`/signup`](https://twiggydg.vercel.app/signup).)*

### Automated Test Token (`POST /api/eval/token`)
Creates a fresh isolated user and returns a bearer token valid for both REST and `/mcp`:
```bash
curl -sS -X POST https://twiggydg.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```
Response: `{ "token": "<jwt-bearer-token>" }` · Allowed `diet`: `"veg"`, `"jain"`, `"eggetarian"`, `"nonveg"`.

### Connect an MCP Client (Claude, Cursor, MCP Inspector)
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
- **Unified URL (Vercel proxy):** `https://twiggydg.vercel.app/mcp`
- **Direct backend (Northflank, best for long-lived SSE):** `https://http--twiggy-backend--5dzwpn9k9vdp.code.run/mcp`
- **Exposed tools (exact names):** `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`

---

## Feature Status

| Area | Status | Details |
| --- | --- | --- |
| **M1** Auth & profile | Done | Sign up / log in, JWT per-user isolation, address, diet, allergens, budget |
| **M2** Commerce API | Done | Filters, Haversine + prep-time ETA, closed-restaurant blocking, order lifecycle simulator (`PLACED` → `DELIVERED`) |
| **M3** MCP server | Done | Remote Streamable HTTP (`/mcp` & `/mcp/`), typed schemas, bearer auth, server-issued `confirmation_id` |
| **M4** Genie agent | Done | Multi-turn cart edits (`replace_dish_id`), clarifying questions, explicit `"yes"` confirmation |
| **M5** Code guardrails | Done | Allergen, diet, closed-restaurant, single-restaurant, >₹2,000 re-confirm, prompt-injection defense (`onnx` / `lakera`) |
| **M6** Evals | Done | **32/40 (80.0%)** deterministic & LLM-as-a-Judge, **40/40 safety**, **0 violations**, **89.7%** Lakera accuracy, **5/5** MCP contract checks |
| **G1** Streaming tool trace | Done | Live SSE token stream + visible tool calls and timings |
| **G2** Preference memory | Done | Cross-thread soft preferences (`remember_preference` / `forget_preference`) in Postgres store |
| **G3** Live order tracking | Partial | `track_order` tool & order status simulator implemented; chat-push live stream not wired |
| **Bonus** Hinglish confirm | Partial | Confirmation intent classifier handles natural & Hinglish replies (e.g. `"haan kar do"`) |
| **Bonus** Voice / Group / Weather | Not built | Out of scope for this submission |

---

## AI Usage Log

AI coding assistants were used throughout for **technical discussions, debugging, and writing implementation code** — primarily **orchestrated, reviewed, and tested by me**.

- **Owned by me:** modular architecture, clean-code standards, abstractions, guardrail design, UI/UX design direction, evaluation strategy, and end-to-end verification (MCP clients, live deployments, and eval runs).
- **Accelerated by AI:** scaffolding and implementing backend/frontend code from my designs, writing tests and eval harnesses, debugging deployment/proxy issues, and drafting documentation.

---

## Links & Verification

- **OpenAPI Docs:** [Live Swagger UI](https://http--twiggy-backend--5dzwpn9k9vdp.code.run/docs) · [OpenAPI JSON](https://http--twiggy-backend--5dzwpn9k9vdp.code.run/openapi.json) · Local: `http://127.0.0.1:8000/docs`
- **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Evaluations:** [EVALUATION.md](EVALUATION.md) · [Raw Reports Index](backend/evals/README.md)

```bash
cd backend && uv run pytest            # backend unit & integration tests
cd frontend && npm run lint && npm run build
```
