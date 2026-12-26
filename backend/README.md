# Twiggy Genie · backend

Async FastAPI backend combining the **Twiggy Commerce API**, **Streamable HTTP MCP server (`/mcp`)**, and **Genie LangGraph agent (`/api/chat/stream`)** over PostgreSQL 17.

See the root [README.md](../README.md), [ARCHITECTURE.md](../ARCHITECTURE.md), and [EVALUATION.md](../EVALUATION.md) for full system documentation and benchmarks.

## Run Locally

```bash
cp .env.example .env   # set DATABASE_URL, JWT_SECRET_KEY, and one LLM key
uv sync
uv run python -m app.seed
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Health check: `GET http://127.0.0.1:8000/health`
- OpenAPI docs: `http://127.0.0.1:8000/docs`
- MCP endpoint: `http://127.0.0.1:8000/mcp` (requires `Authorization: Bearer <jwt>`)

## Tests & Evaluations

```bash
uv run pytest                             # unit & integration tests
uv run python scripts/run_mcp_evals.py    # LLM-free MCP contract suite (5/5)
uv run python scripts/run_evals.py --limit 40 --out evals/report.json
uv run pytest tests/test_deepeval.py      # DeepEval deterministic metrics
```

## Genie CLI

Registered as `genie` (`src/app/cli.py`) for quick local agent runs and debugging:

```bash
uv run genie turn "spicy veg under 300"   # single agent turn
uv run genie replay "msg 1" "msg 2"       # multi-turn replay on one thread
uv run genie list-intents --pretty        # browse sample intents
uv run genie eval --limit 5 --pretty      # run targeted deterministic evals
```

## Docker Build Options

- `PRELOAD_ONNX=1` *(default)*: preloads the local INT8 ONNX prompt-injection model at build time and sets `HF_HUB_OFFLINE=1` at runtime.
- `PRELOAD_ONNX=0`: skips baking the ONNX model into the image (used on memory-constrained hosts with `INJECTION_DETECTOR=lakera`) and leaves `HF_HUB_OFFLINE=0`.
