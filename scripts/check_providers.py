#!/usr/bin/env python3
"""Check every LLM provider configured in backend/.env.

Sends a tiny test completion to each provider using its configured model,
reports whether it is usable for testing, flags .env vs config.py key-name
mismatches, and lists available (especially free) models whenever a provider
returns a model error or has no model configured.

Usage (from repo root):
    uv --directory backend run python ../scripts/check_providers.py
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from pathlib import Path
import time
from typing import Any

import httpx

REPO_ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = REPO_ROOT / "backend" / ".env"
TEST_PROMPT = "Reply with just OK."
TIMEOUT = httpx.Timeout(25.0, connect=10.0)
MAX_MODELS_SHOWN = 15

MODEL_ERROR_TOKENS = (
    "model",
    "decommissioned",
    "not found",
    "does not exist",
    "unknown",
    "unsupported",
    "invalid_model",
    "no such",
    "not available",
    "deprecated",
    "endpoint",
)

# Canonical config.py names paired with known typo/alternate names found in .env.
ENV_ALIASES: dict[str, tuple[str, ...]] = {
    "GROQ_API_KEY": ("GROQ_API_KEY",),
    "GEMINI_API_KEY": ("GEMINI_API_KEY", "GOOGLE_API_KEY"),
    "OPENROUTER_API_KEY": ("OPENROUTER_API_KEY",),
    "MISTRAL_API_KEY": ("MISTRAL_API_KEY", "MISTRALAI_API_KEY"),
    "CEREBRAS_API_KEY": ("CEREBRAS_API_KEY",),
    "NVIDIA_API_KEY": ("NVIDIA_API_KEY",),
    "HUGGINGFACE_API_KEY": ("HUGGINGFACE_API_KEY", "HF_TOKEN"),
    "CLOUDFLARE_API_KEY": ("CLOUDFLARE_API_KEY", "CLOUDFARE_API_KEY"),
    "CLOUDFLARE_ACCOUNT_ID": ("CLOUDFLARE_ACCOUNT_ID", "CLOUDFARE_WORKER_ID"),
    "OLLAMA_API_KEY": ("OLLAMA_API_KEY",),
}


@dataclass
class CheckResult:
    provider: str
    model: str
    usable: bool
    status: str
    latency_ms: int | None = None
    detail: str = ""
    warnings: list[str] = field(default_factory=list)
    suggested_models: list[str] = field(default_factory=list)


def load_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in ("'", '"'):
            val = val[1:-1]
        values[key] = val
    return values


def resolve_env(
    env: dict[str, str], canonical: str
) -> tuple[str | None, list[str]]:
    aliases = ENV_ALIASES.get(canonical, (canonical,))
    for name in aliases:
        value = env.get(name, "").strip()
        if value:
            warnings = []
            if name != canonical:
                warnings.append(
                    f"env key mismatch: found {name}, config.py expects {canonical}"
                )
            return value, warnings
    return None, []


def extract_error(resp: httpx.Response) -> str:
    try:
        data = resp.json()
    except ValueError:
        return resp.text.strip().replace("\n", " ")[:220]

    if isinstance(data, dict):
        err = data.get("error")
        if isinstance(err, dict):
            msg = err.get("message") or err.get("code") or str(err)
            return str(msg).replace("\n", " ")[:220]
        if err:
            return str(err).replace("\n", " ")[:220]
        if "errors" in data and isinstance(data["errors"], list) and data["errors"]:
            first = data["errors"][0]
            if isinstance(first, dict):
                return str(first.get("message", first)).replace("\n", " ")[:220]
            return str(first)[:220]
        if "detail" in data:
            return str(data["detail"]).replace("\n", " ")[:220]
        if "message" in data:
            return str(data["message"]).replace("\n", " ")[:220]
    return str(data)[:220]


def classify_failure(status_code: int, message: str) -> str:
    low = message.lower()
    if status_code in (401, 403):
        if "credit" in low or "quota" in low or "billing" in low:
            return "QUOTA_ERROR"
        return "AUTH_ERROR"
    if status_code == 402:
        return "QUOTA_ERROR"
    if status_code == 429:
        if "credit" in low or "quota" in low or "exceeded" in low:
            return "QUOTA_ERROR"
        return "RATE_LIMITED"
    if status_code in (400, 404, 422) and any(t in low for t in MODEL_ERROR_TOKENS):
        return "MODEL_ERROR"
    if status_code == 404:
        return "MODEL_ERROR"
    if status_code >= 500:
        return "SERVER_ERROR"
    return f"HTTP_{status_code}"


def extract_reply(data: dict[str, Any]) -> str:
    choices = data.get("choices")
    if isinstance(choices, list) and choices:
        msg = choices[0].get("message") or {}
        content = msg.get("content")
        if content:
            return str(content).strip().replace("\n", " ")[:40]
        reasoning = msg.get("reasoning_content") or msg.get("reasoning")
        if reasoning:
            return str(reasoning).strip().replace("\n", " ")[:40]
    return "OK"


async def check_openai_compatible(
    client: httpx.AsyncClient,
    *,
    provider: str,
    base_url: str,
    api_key: str | None,
    model: str,
    warnings: list[str],
    models_url: str | None = None,
    free_filter: bool = False,
) -> CheckResult:
    if not api_key:
        return CheckResult(provider, model, False, "MISSING_KEY", detail="No API key in .env", warnings=warnings)

    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    list_url = models_url or f"{base_url.rstrip('/')}/models"

    if not model:
        suggested = await fetch_openai_models(client, list_url, headers, free_only=free_filter)
        return CheckResult(
            provider,
            "(unset)",
            False,
            "MODEL_ERROR",
            detail="No model configured in .env",
            warnings=warnings,
            suggested_models=suggested,
        )

    payload = {
        "model": model,
        "messages": [{"role": "user", "content": TEST_PROMPT}],
        "max_tokens": 32,
        "temperature": 0,
    }
    start = time.monotonic()
    try:
        resp = await client.post(f"{base_url.rstrip('/')}/chat/completions", headers=headers, json=payload)
    except httpx.HTTPError as exc:
        return CheckResult(provider, model, False, "CONNECTION_ERROR", detail=str(exc)[:180], warnings=warnings)

    latency_ms = int((time.monotonic() - start) * 1000)
    if 200 <= resp.status_code < 300:
        data = resp.json()
        reply = extract_reply(data)
        return CheckResult(
            provider, model, True, "OK", latency_ms=latency_ms, detail=f"reply={reply!r}", warnings=warnings
        )

    err_msg = extract_error(resp)
    status = classify_failure(resp.status_code, err_msg)
    suggested: list[str] = []
    if status in ("MODEL_ERROR", "QUOTA_ERROR", "HTTP_400", "HTTP_404"):
        suggested = await fetch_openai_models(client, list_url, headers, free_only=free_filter)

    return CheckResult(
        provider,
        model,
        False,
        status,
        latency_ms=latency_ms,
        detail=f"HTTP {resp.status_code}: {err_msg}",
        warnings=warnings,
        suggested_models=suggested,
    )


async def fetch_openai_models(
    client: httpx.AsyncClient,
    url: str,
    headers: dict[str, str],
    *,
    free_only: bool = False,
) -> list[str]:
    try:
        resp = await client.get(url, headers=headers)
        if resp.status_code != 200:
            return []
        data = resp.json()
    except (httpx.HTTPError, ValueError):
        return []

    items = data.get("data") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return []

    models: list[str] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        mid = str(item.get("id", "")).strip()
        if not mid:
            continue
        if free_only:
            pricing = item.get("pricing") or {}
            is_free_price = (
                str(pricing.get("prompt", "")) in ("0", "0.0")
                and str(pricing.get("completion", "")) in ("0", "0.0")
            )
            if ":free" in mid or is_free_price:
                models.append(mid)
        else:
            models.append(mid)

    if free_only:
        models.sort(key=lambda m: (":free" not in m, m))
    else:
        models.sort()
    return models[:MAX_MODELS_SHOWN]


async def check_gemini(client: httpx.AsyncClient, env: dict[str, str]) -> CheckResult:
    api_key, warnings = resolve_env(env, "GEMINI_API_KEY")
    model = env.get("GEMINI_MODEL", "").strip()
    if not api_key:
        return CheckResult("gemini", model, False, "MISSING_KEY", detail="No API key in .env", warnings=warnings)

    base = "https://generativelanguage.googleapis.com/v1beta"
    if not model:
        suggested = await fetch_gemini_models(client, base, api_key)
        return CheckResult(
            "gemini",
            "(unset)",
            False,
            "MODEL_ERROR",
            detail="No model configured in .env",
            warnings=warnings,
            suggested_models=suggested,
        )

    url = f"{base}/models/{model}:generateContent"
    params = {"key": api_key}
    payload = {
        "contents": [{"parts": [{"text": TEST_PROMPT}]}],
        "generationConfig": {"maxOutputTokens": 16, "temperature": 0},
    }
    start = time.monotonic()
    try:
        resp = await client.post(url, params=params, json=payload)
    except httpx.HTTPError as exc:
        return CheckResult("gemini", model, False, "CONNECTION_ERROR", detail=str(exc)[:180], warnings=warnings)

    latency_ms = int((time.monotonic() - start) * 1000)
    if 200 <= resp.status_code < 300:
        data = resp.json()
        reply = "OK"
        candidates = data.get("candidates") or []
        if candidates:
            parts = (candidates[0].get("content") or {}).get("parts") or []
            if parts and parts[0].get("text"):
                reply = str(parts[0]["text"]).strip()[:40]
        return CheckResult(
            "gemini", model, True, "OK", latency_ms=latency_ms, detail=f"reply={reply!r}", warnings=warnings
        )

    err_msg = extract_error(resp)
    status = classify_failure(resp.status_code, err_msg)
    suggested: list[str] = []
    if status in ("MODEL_ERROR", "QUOTA_ERROR", "HTTP_400", "HTTP_404"):
        suggested = await fetch_gemini_models(client, base, api_key)

    return CheckResult(
        "gemini",
        model,
        False,
        status,
        latency_ms=latency_ms,
        detail=f"HTTP {resp.status_code}: {err_msg}",
        warnings=warnings,
        suggested_models=suggested,
    )


async def fetch_gemini_models(client: httpx.AsyncClient, base: str, api_key: str) -> list[str]:
    try:
        resp = await client.get(f"{base}/models", params={"key": api_key})
        if resp.status_code != 200:
            return []
        data = resp.json()
    except (httpx.HTTPError, ValueError):
        return []

    out: list[str] = []
    for item in data.get("models", []):
        methods = item.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        name = str(item.get("name", "")).removeprefix("models/")
        if name:
            out.append(name)
    out.sort(key=lambda n: ("flash" not in n, "gemini" not in n, n))
    return out[:MAX_MODELS_SHOWN]


async def check_cloudflare(client: httpx.AsyncClient, env: dict[str, str]) -> CheckResult:
    api_key, w1 = resolve_env(env, "CLOUDFLARE_API_KEY")
    account_id, w2 = resolve_env(env, "CLOUDFLARE_ACCOUNT_ID")
    warnings = w1 + w2
    model = env.get("CLOUDFLARE_MODEL", "").strip()
    if not api_key or not account_id:
        missing = [n for n, v in (("API key", api_key), ("account/worker ID", account_id)) if not v]
        return CheckResult(
            "cloudflare",
            model,
            False,
            "MISSING_KEY",
            detail=f"Missing {', '.join(missing)}",
            warnings=warnings,
        )

    base = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    if not model:
        suggested = await fetch_cloudflare_models(client, base, headers)
        return CheckResult(
            "cloudflare",
            "(unset)",
            False,
            "MODEL_ERROR",
            detail="No model configured in .env",
            warnings=warnings,
            suggested_models=suggested,
        )

    start = time.monotonic()
    try:
        resp = await client.post(
            f"{base}/run/{model}",
            headers=headers,
            json={"messages": [{"role": "user", "content": TEST_PROMPT}], "max_tokens": 32},
        )
    except httpx.HTTPError as exc:
        return CheckResult("cloudflare", model, False, "CONNECTION_ERROR", detail=str(exc)[:180], warnings=warnings)

    latency_ms = int((time.monotonic() - start) * 1000)
    if 200 <= resp.status_code < 300:
        data = resp.json()
        if data.get("success", True):
            result_obj = data.get("result") or {}
            reply = str(result_obj.get("response", "OK")).strip().replace("\n", " ")[:40]
            return CheckResult(
                "cloudflare", model, True, "OK", latency_ms=latency_ms, detail=f"reply={reply!r}", warnings=warnings
            )

    err_msg = extract_error(resp)
    status = classify_failure(resp.status_code, err_msg)
    suggested: list[str] = []
    if status in ("MODEL_ERROR", "HTTP_400", "HTTP_404"):
        suggested = await fetch_cloudflare_models(client, base, headers)
    return CheckResult(
        "cloudflare",
        model,
        False,
        status,
        latency_ms=latency_ms,
        detail=f"HTTP {resp.status_code}: {err_msg}",
        warnings=warnings,
        suggested_models=suggested,
    )


async def fetch_cloudflare_models(
    client: httpx.AsyncClient, base: str, headers: dict[str, str]
) -> list[str]:
    try:
        resp = await client.get(f"{base}/models/search", headers=headers, params={"task": "Text Generation"})
        if resp.status_code != 200:
            return []
        data = resp.json()
    except (httpx.HTTPError, ValueError):
        return []
    out = [str(m.get("name", "")) for m in data.get("result", []) if m.get("name")]
    return sorted(out)[:MAX_MODELS_SHOWN]


async def check_ollama(client: httpx.AsyncClient, env: dict[str, str]) -> CheckResult:
    api_key, warnings = resolve_env(env, "OLLAMA_API_KEY")
    model = env.get("OLLAMA_MODEL", "").strip()
    configured_base = env.get("OLLAMA_BASE_URL", "").strip()

    if configured_base:
        base_url = configured_base.rstrip("/")
    elif api_key and "cloud" in model.lower():
        base_url = "https://ollama.com"
        warnings.append(
            "OLLAMA_BASE_URL is unset in .env (config.py defaults to http://localhost:11434; testing https://ollama.com for cloud model)"
        )
    else:
        base_url = "http://localhost:11434"

    headers: dict[str, str] = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    if not model:
        suggested = await fetch_ollama_models(client, base_url, headers)
        return CheckResult(
            "ollama",
            "(unset)",
            False,
            "MODEL_ERROR",
            detail="No model configured in .env",
            warnings=warnings,
            suggested_models=suggested,
        )

    start = time.monotonic()
    try:
        resp = await client.post(
            f"{base_url}/api/chat",
            headers=headers,
            json={
                "model": model,
                "messages": [{"role": "user", "content": TEST_PROMPT}],
                "stream": False,
                "options": {"num_predict": 32},
            },
        )
    except httpx.HTTPError as exc:
        return CheckResult(
            "ollama",
            model,
            False,
            "CONNECTION_ERROR",
            detail=f"{base_url}: {str(exc)[:160]}",
            warnings=warnings,
        )

    latency_ms = int((time.monotonic() - start) * 1000)
    if 200 <= resp.status_code < 300:
        data = resp.json()
        reply = str((data.get("message") or {}).get("content", "OK")).strip().replace("\n", " ")[:40]
        return CheckResult(
            "ollama", model, True, "OK", latency_ms=latency_ms, detail=f"({base_url}) reply={reply!r}", warnings=warnings
        )

    err_msg = extract_error(resp)
    status = classify_failure(resp.status_code, err_msg)
    suggested: list[str] = []
    if status in ("MODEL_ERROR", "HTTP_400", "HTTP_404"):
        suggested = await fetch_ollama_models(client, base_url, headers)
    return CheckResult(
        "ollama",
        model,
        False,
        status,
        latency_ms=latency_ms,
        detail=f"({base_url}) HTTP {resp.status_code}: {err_msg}",
        warnings=warnings,
        suggested_models=suggested,
    )


async def fetch_ollama_models(
    client: httpx.AsyncClient, base_url: str, headers: dict[str, str]
) -> list[str]:
    try:
        resp = await client.get(f"{base_url}/api/tags", headers=headers)
        if resp.status_code != 200:
            return []
        data = resp.json()
    except (httpx.HTTPError, ValueError):
        return []
    out = [str(m.get("name", "")) for m in data.get("models", []) if m.get("name")]
    return sorted(out)[:MAX_MODELS_SHOWN]


async def run_all(env: dict[str, str]) -> list[CheckResult]:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        groq_key, groq_w = resolve_env(env, "GROQ_API_KEY")
        openrouter_key, or_w = resolve_env(env, "OPENROUTER_API_KEY")
        mistral_key, mistral_w = resolve_env(env, "MISTRAL_API_KEY")
        cerebras_key, cerebras_w = resolve_env(env, "CEREBRAS_API_KEY")
        nvidia_key, nvidia_w = resolve_env(env, "NVIDIA_API_KEY")
        hf_key, hf_w = resolve_env(env, "HUGGINGFACE_API_KEY")

        tasks = [
            check_openai_compatible(
                client,
                provider="groq",
                base_url="https://api.groq.com/openai/v1",
                api_key=groq_key,
                model=env.get("GROQ_MODEL", "").strip(),
                warnings=groq_w,
            ),
            check_gemini(client, env),
            check_openai_compatible(
                client,
                provider="openrouter",
                base_url="https://openrouter.ai/api/v1",
                api_key=openrouter_key,
                model=env.get("OPENROUTER_MODEL", "").strip(),
                warnings=or_w,
                free_filter=True,
            ),
            check_openai_compatible(
                client,
                provider="mistral",
                base_url="https://api.mistral.ai/v1",
                api_key=mistral_key,
                model=env.get("MISTRAL_MODEL", "").strip(),
                warnings=mistral_w,
            ),
            check_openai_compatible(
                client,
                provider="cerebras",
                base_url="https://api.cerebras.ai/v1",
                api_key=cerebras_key,
                model=env.get("CEREBRAS_MODEL", "").strip(),
                warnings=cerebras_w,
            ),
            check_openai_compatible(
                client,
                provider="nvidia",
                base_url="https://integrate.api.nvidia.com/v1",
                api_key=nvidia_key,
                model=env.get("NVIDIA_MODEL", "").strip(),
                warnings=nvidia_w,
            ),
            check_openai_compatible(
                client,
                provider="huggingface",
                base_url="https://router.huggingface.co/v1",
                api_key=hf_key,
                model=env.get("HUGGINGFACE_MODEL", "").strip(),
                warnings=hf_w,
            ),
            check_cloudflare(client, env),
            check_ollama(client, env),
        ]
        return await asyncio.gather(*tasks)


def print_report(results: list[CheckResult]) -> None:
    print(f"\nLoaded env from: {ENV_PATH}\n")
    print(f"{'PROVIDER':<13} {'USABLE':<7} {'STATUS':<17} {'LATENCY':<9} MODEL")
    print("-" * 92)
    for r in results:
        usable = "YES" if r.usable else "NO"
        latency = f"{r.latency_ms}ms" if r.latency_ms is not None else "-"
        print(f"{r.provider:<13} {usable:<7} {r.status:<17} {latency:<9} {r.model}")
        if r.detail:
            print(f"  detail: {r.detail}")
        for w in r.warnings:
            print(f"  warn:   {w}")
        if r.suggested_models:
            label = "free models" if r.provider == "openrouter" else "available models"
            print(f"  {label} ({len(r.suggested_models)} shown):")
            for m in r.suggested_models:
                print(f"    - {m}")
        print()

    usable_names = [r.provider for r in results if r.usable]
    print(f"Summary: {len(usable_names)}/{len(results)} providers ready for testing: {', '.join(usable_names) or 'none'}")


async def main() -> None:
    env = load_env(ENV_PATH)
    if not env:
        raise SystemExit(f"No variables loaded from {ENV_PATH}")
    results = await run_all(env)
    print_report(results)


if __name__ == "__main__":
    asyncio.run(main())
