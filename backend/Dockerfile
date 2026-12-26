FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /usr/local/bin/uv

WORKDIR /app
ENV UV_LINK_MODE=copy
COPY pyproject.toml uv.lock ./
RUN uv sync --no-cache \
    --frozen --no-dev --no-install-project --no-install-package deepeval

# Keep the model layer cached when unrelated application code changes.
ARG PRELOAD_ONNX=1
ENV HF_HOME=/app/huggingface
COPY src/app/agent/security.py ./src/app/agent/security.py
RUN if [ "$PRELOAD_ONNX" = "1" ]; then \
      .venv/bin/python -c "import runpy; runpy.run_path('src/app/agent/security.py')['OnnxPromptInjectionDetector']()"; \
    fi

COPY README.md ./
COPY src ./src
RUN uv sync --no-cache \
    --frozen --no-dev --no-install-package deepeval

FROM python:3.13-slim
ARG PRELOAD_ONNX=1
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home twiggy

WORKDIR /app
ENV PATH="/app/.venv/bin:$PATH" \
    HF_HOME=/app/huggingface \
    HF_HUB_OFFLINE=${PRELOAD_ONNX} \
    PYTHONUNBUFFERED=1 \
    PORT=8000
COPY --from=build --chown=twiggy:twiggy /app /app
COPY --chown=twiggy:twiggy data/twiggy_genie_v1/*.json ./data/twiggy_genie_v1/
RUN mkdir /app/logs && chown twiggy:twiggy /app/logs
USER twiggy

EXPOSE 8000
CMD ["sh", "-c", "export MCP_URL=\"${MCP_URL:-http://127.0.0.1:$PORT/mcp}\"; exec uvicorn app.main:app --host 0.0.0.0 --port \"$PORT\" --workers 1"]
