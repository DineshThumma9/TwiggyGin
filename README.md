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

The root [Render Blueprint](render.yaml) configures the Docker backend and
PostgreSQL in Singapore. Supply `SARVAM_API_KEY` when creating the Blueprint.
Render generates the JWT secret and supplies the internal database URL.
The app selects asyncpg for PostgreSQL. The Blueprint uses Sarvam Gemma 4,
enables evaluation tokens and runs `python -m app.seed` before each deployment
to insert or update catalogue records.

The image bundles the ONNX detector. Startup loads it before serving `/health`.
One Uvicorn worker uses Render's `PORT` for HTTP and Genie's internal MCP connection.

For Vercel, set the root directory to `frontend` and use the Vite preset. Set
`VITE_API_BASE_URL` to the public backend origin before building. For a Docker
build, pass that value with `--build-arg VITE_API_BASE_URL=https://api.example.com`.
When the frontend URL is available, replace the empty `CORS_ORIGINS` array
in `render.yaml` with a JSON list of allowed frontend origins,
such as `["https://twiggy.example.com"]`.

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
| `SARVAM_API_KEY` / `SARVAM_MODEL` | For `LLM_PROVIDER=sarvam`, set the API key and optionally override the default model `sarvam-105b`. |
| `MISTRAL_API_KEY` / `GROQ_API_KEY` / `NVIDIA_API_KEY` / `OPENROUTER_API_KEY` | Provider API keys (only the active provider is required) |
| `LANGSMITH_API_KEY`, `LANGCHAIN_TRACING_V2`, `LANGCHAIN_PROJECT` | Optional LangSmith observability (automatically exported to `os.environ` by `app.config`) |

---

## Getting a Test Token (Automated Tests & MCP Clients)

With `ENABLE_EVAL_AUTH=true`, `POST /api/eval/token` creates a fresh isolated user with the requested profile and returns a bearer token valid for both the REST API and `/mcp`:

```bash
curl -sS -X POST http://127.0.0.1:8000/api/eval/token \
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

Endpoint: `http://127.0.0.1:8000/mcp` (Streamable HTTP) with header `Authorization: Bearer <token>`.

Example config for MCP-compatible clients (Cursor / Claude Desktop / MCP Inspector):

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "http://127.0.0.1:8000/mcp/",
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

| Report | Evaluated | Overall Pass Rate | Task Success | Safety Constraints | Confirmation Flow | Avg Tool Calls | Avg Latency |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `evals/deterministic_report.json` → [`deepeval_report.json`](backend/evals/deepeval_report.json) | 40 / 40 | **82.5%** | 33 / 40 (82.5%) | **40 / 40 (100%)** | **40 / 40 (100%)** | 4.75 | 42.5 s |
| `evals/nvidia_limit8_full40.json` → [`deepeval_nvidia_full40.json`](backend/evals/deepeval_nvidia_full40.json) | 40 / 40 | **97.5%** | 39 / 40 (97.5%) | **40 / 40 (100%)** | 39 / 40 (97.5%) | 3.23 | 25.4 s |

### Reproducing evals

```bash
cd backend

# Run the DeepEval test suite (Golden dataset, ToolCorrectnessMetric, ConversationalTestCase)
uv run pytest tests/test_deepeval.py

# Include opt-in GEval LLM-as-judge tests using your configured LLM provider
DEEPEVAL_LLM_JUDGE=1 uv run pytest tests/test_deepeval.py -m llm_judge
```

---

## Tests & Build

```bash
# Backend unit & integration tests
cd backend
uv run pytest

# Frontend typecheck & production build
cd frontend
npm run build
```

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the system diagram, guardrail design, and key engineering decisions.
