"""Role-scoped LLM agent construction.

Each specialist gets its own LangChain agent with only its own tools and
prompt. The agent cannot call another role's tools.
"""

from __future__ import annotations
from typing import Any
import httpx
import socket
import types
import aiohttp
from langchain_cerebras import ChatCerebras
from langchain_cloudflare import ChatCloudflareWorkersAI
from langchain_groq import ChatGroq
from langchain_huggingface import ChatHuggingFace, HuggingFaceEndpoint
from langchain_mistralai import ChatMistralAI
from langchain.agents import create_agent
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_nvidia_ai_endpoints import ChatNVIDIA
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_ollama import ChatOllama
from langchain_openai import ChatOpenAI
from ..config import settings
import logging 

log = logging.getLogger(__name__)


def _ollama_headers() -> dict[str, str]:
    if settings.ollama_api_key:
        return {"Authorization": f"Bearer {settings.ollama_api_key}"}
    return {}


_ORIG_GETADDRINFO = socket.getaddrinfo


def _ipv4_first(*args, **kwargs):
    infos = _ORIG_GETADDRINFO(*args, **kwargs)
    return sorted(infos, key=lambda info: info[0] != socket.AF_INET)


def _prefer_ipv4() -> None:
    if socket.getaddrinfo is _ORIG_GETADDRINFO:
        socket.getaddrinfo = _ipv4_first


def _nvidia_model(model_name: str) -> ChatNVIDIA:
    # NAT64 DNS returns IPv6 first; sort IPv4 first but keep IPv6 as fallback.
    _prefer_ipv4()
    model = ChatNVIDIA(
        model=model_name,
        api_key=settings.nvidia_api_key,
        max_completion_tokens=settings.llm_max_tokens,
        timeout=settings.llm_timeout,
    )
    # uvloop resolves through libuv, bypassing the getaddrinfo patch above.
    # Pinning the connector is the only family switch the SDK exposes.
    client = model._async_client

    def _ipv4_session(self):
        connector = aiohttp.TCPConnector(
            ssl=self._build_ssl_context(),
            family=socket.AF_INET,
        )
        timeout = aiohttp.ClientTimeout(
            connect=self.timeout,
            sock_connect=self.timeout,
            sock_read=self.timeout,
        )
        return aiohttp.ClientSession(connector=connector, timeout=timeout)

    client.get_async_session_fn = types.MethodType(_ipv4_session, client)
    return model


models =   {

"groq": lambda model_name:ChatGroq(
    model=model_name,
    groq_api_key=settings.groq_api_key,
    timeout=settings.llm_timeout,
    max_tokens=settings.llm_max_tokens,
    ),

"ollama" : lambda model_name: ChatOllama(
    model=model_name or settings.ollama_model,
    base_url=settings.ollama_base_url,
    num_predict=settings.llm_max_tokens,
    timeout=settings.llm_timeout,
    sync_client_kwargs={
        "headers": _ollama_headers(),
        "transport": httpx.HTTPTransport(retries=3),
    },
    async_client_kwargs={
        "headers": _ollama_headers(),
        "transport": httpx.AsyncHTTPTransport(retries=3),
    },
),

"mistral": lambda model_name: ChatMistralAI(
    model=model_name,
    mistral_api_key=settings.mistral_api_key,
    timeout=settings.llm_timeout,
    max_tokens=settings.llm_max_tokens,
),

"gemini": lambda model_name: ChatGoogleGenerativeAI(
    model=model_name,
    google_api_key=settings.gemini_api_key,
    timeout=settings.llm_timeout,
    max_output_tokens=settings.llm_max_tokens,
),
"openrouter": lambda model_name: ChatOpenAI(
    model=model_name,
    base_url="https://openrouter.ai/api/v1",
    api_key=settings.openrouter_api_key,
    timeout=settings.llm_timeout,
    max_tokens=settings.llm_max_tokens,
),
"nvidia": _nvidia_model,
"huggingface": lambda model_name: ChatHuggingFace(
    llm=HuggingFaceEndpoint(
        repo_id=model_name,
        task="text-generation",
        huggingfacehub_api_token=settings.huggingface_api_key,
        max_new_tokens=settings.llm_max_tokens,
        timeout=settings.llm_timeout,
    )
),
"cerebras": lambda model_name: ChatCerebras(
    model=model_name,
    cerebras_api_key=settings.cerebras_api_key,
    timeout=settings.llm_timeout,
    max_tokens=settings.llm_max_tokens,
),
"cloudflare": lambda model_name: ChatCloudflareWorkersAI(
    model=model_name,
    api_token=settings.cloudflare_api_key,
    account_id=settings.cloudflare_account_id,
    request_timeout=settings.llm_timeout,
    max_tokens=settings.llm_max_tokens,
),
}




def _resolve_model(provider: str, override_model: str | None) -> str:
    """Role override first, then the provider's default model, then the global one."""
    if override_model:
        return override_model
    provider_default = getattr(settings, f"{provider}_model", None)
    return provider_default or settings.llm_model


def _get_model(
    override_model: str | None = None, override_provider: str | None = None
) -> BaseChatModel:
    provider = (override_provider or settings.llm_provider).lower()
    model_name = _resolve_model(provider, override_model)

    if provider not in models:
        raise ValueError(
            f"{provider} not available; expected one of {tuple(models)}"
        )

    return models[provider](model_name)

