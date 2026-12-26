# Twiggy Genie Architecture

Three logical pieces — **Twiggy Commerce API**, **Twiggy MCP Server**, and **Genie Web App** — backed by PostgreSQL 17. On deployment, FastAPI mounts `/mcp` in the same async process so REST and MCP share one modular service layer (`backend/src/app/services/`) and identical code-level guardrails.

---

## System Diagram

```mermaid
flowchart LR
  subgraph Client["Clients"]
    Web["Genie Web App<br/>React 19 · Zustand · Zod · Tailwind"]
    Ext["External MCP Clients<br/>Claude · Cursor · MCP Inspector"]
  end

  subgraph Edge["Entrypoint"]
    Vercel["Vercel SPA + Rewrites<br/>/api/* · /mcp · /mcp/*"]
  end

  subgraph App["FastAPI Backend (async, modular)"]
    Auth["Bearer JWT Auth<br/>protect_mcp_endpoint / deps"]
    REST["REST Routers<br/>/api/auth · catalog · cart · orders · chat"]
    MCP["FastMCP Streamable HTTP<br/>/mcp (8 tools)"]
    Agent["Genie Agent (LangGraph)<br/>middleware + 8 MCP + 2 memory tools"]
    Services["Shared Services + Guardrails<br/>catalog · cart · orders · guardrails"]
    Usage["Per-Role Usage Tracker<br/>usage.py (RoleUsageCallback)"]
  end

  subgraph Guard["External / Local Checks"]
    Det["Prompt-Injection Detector<br/>Lakera Guard v2 (prod) or INT8 ONNX"]
    LLM["LLM Provider<br/>Sarvam / NVIDIA / Groq / etc."]
  end

  subgraph DB["PostgreSQL 17"]
    Tables["App Tables<br/>users · restaurants · dishes · cart_items<br/>order_confirmations · orders · order_items · delivery_notes"]
    LG["LangGraph Persistence<br/>AsyncPostgresSaver + AsyncPostgresStore"]
  end

  Web --> Vercel
  Ext --> Vercel
  Vercel --> Auth
  Auth --> REST
  Auth --> MCP
  REST --> Agent
  Agent -->|"Bearer JWT (cached schemas)"| MCP
  Agent --> Det
  Agent --> LLM
  Agent --> Usage
  Agent --> LG
  REST --> Services
  MCP --> Services
  Services --> Tables
```

---

## Stack

- **Frontend (`frontend/`):** React 19, Vite 8, TypeScript, **Zustand** (state management), **Zod** (validation), Tailwind CSS v4, shadcn-style UI components (`components.json`), `react-markdown`, `lucide-react`, `gsap`.
- **Backend (`backend/src/app/`):** Async-first FastAPI + SQLModel + PostgreSQL 17 (`asyncpg`), modular layout: `routers/`, `services/`, `mcp/`, `agent/`, `models/`, `schemas/`.
- **MCP Server (`mcp/mcp.py`):** Remote Streamable HTTP mounted at `/mcp` (middleware rewrites `/mcp` → `/mcp/` internally so clients never hit a 307 redirect). Exposes the exact 8 required tools and strips free-form restaurant `description` fields from assistant-facing outputs.
- **Shared Service Layer (`services/`):** Both REST routes and MCP tools call the same `catalog.py`, `cart.py`, `orders.py`, `guardrails.py`, and `auth.py` functions — zero duplicated business logic.

---

## Data Model

Defined in [`backend/src/app/models/`](backend/src/app/models/) (SQLModel / PostgreSQL 17):

```py
class User:                  # table: users
    id: UUID                 # PK
    email: str               # unique, normalized, indexed
    password_hash: str
    city: str
    address: str
    lat: float
    lng: float
    diet: DietType           # "veg" | "jain" | "eggetarian" | "nonveg"
    allergens: list[str]     # JSON
    default_budget: int      # default 500
    is_eval_user: bool
    created_at: datetime

class Restaurant:            # table: restaurants
    id: str                  # PK ("R001"–"R120")
    name: str                # indexed
    city: str                # indexed
    cuisine: str             # indexed
    description: str         # raw data, omitted from MCP assistant outputs
    lat: float
    lng: float
    rating: float            # 0.0–5.0
    open_hours: str
    is_open: bool            # indexed; closed restaurants reject orders
    price_band: int          # 1–4

class Dish:                  # table: dishes
    id: str                  # PK ("D0001"–"D3000")
    restaurant_id: str       # FK -> restaurants.id
    name: str                # indexed
    veg_type: VegType        # "veg" | "egg" | "nonveg"
    jain_friendly: bool      # indexed
    spice_level: int         # 0–5, indexed
    allergens: list[str]     # JSON
    price: int               # INR, indexed
    prep_minutes: int
    rating: float            # 0.0–5.0

class CartItem:              # table: cart_items (UNIQUE user_id, dish_id)
    id: UUID                 # PK
    user_id: UUID            # FK -> users.id
    restaurant_id: str       # FK -> restaurants.id
    dish_id: str             # FK -> dishes.id
    quantity: int            # 1–50
    created_at: datetime

class OrderConfirmation:     # table: order_confirmations
    id: UUID                 # PK (confirmation_id required by place_order)
    user_id: UUID            # FK -> users.id
    restaurant_id: str       # FK -> restaurants.id
    cart_hash: str           # SHA-256 of cart items; rejects stale previews
    total_amount: int
    requires_high_value_confirm: bool  # True when total > ₹2,000
    expires_at: datetime
    used_at: datetime | None # single-use; reuse raises ConflictError(confirmation_used)
    created_at: datetime

class Order:                 # table: orders
    id: UUID                 # PK
    user_id: UUID            # FK -> users.id
    restaurant_id: str       # FK -> restaurants.id
    status: OrderStatus      # PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED | CANCELLED
    total_amount: int
    eta_mins: int            # prep_minutes + Haversine travel time
    cancelled_at: datetime | None
    created_at: datetime

class OrderItem:             # table: order_items
    id: UUID                 # PK
    order_id: UUID           # FK -> orders.id
    dish_id: str             # FK -> dishes.id
    dish_name: str           # snapshot at order time
    unit_price: int          # snapshot at order time
    quantity: int            # 1–50

class OrderDeliveryNote:     # table: order_delivery_notes
    order_id: UUID           # PK, FK -> orders.id
    instructions: str
```

LangGraph additionally persists conversation state (`AsyncPostgresSaver`) and cross-thread user preferences (`AsyncPostgresStore`) in PostgreSQL.

### Key Contracts & Runtime Behavior

- **Order lifecycle simulator (`services/orders.py`):** Status advances deterministically from `created_at` — `0s` `PLACED` → `30s` `ACCEPTED` → `60s` `PREPARING` → `120s` `OUT_FOR_DELIVERY` → `180s` `DELIVERED`. `cancel_order` is allowed only while `PLACED` or `ACCEPTED` (atomic update with a 60-second cutoff).
- **Dish-level catalog search:** In addition to `/api/restaurants`, `GET /api/dishes` (`routers/catalog.py`) searches across all dishes with diet, allergen, spice, price, rating, and ETA filters.
- **Chat SSE stream (`POST /api/chat/stream`):** Emits typed Server-Sent Events: `meta`, `token`, `tool_start`, `tool_end`, `preview`, `interrupt`, `done`, and `error` (with `: ping` keepalives every 15 s).

---

## Request Lifecycle & Agent Design

```mermaid
flowchart TD
  A["Incoming request + Authorization: Bearer JWT"] --> B["Decode JWT → user_id<br/>(scoped carts, confirmations, orders, threads)"]
  B --> C["Canonicalize input (security.py)<br/>strip invisible Unicode · decode Base64/hex · normalize"]
  C --> D{"SHA-256 clean cache hit?"}
  D -->|No| E["Prompt-injection detector<br/>Lakera Guard v2 / INT8 ONNX"]
  E -->|"user >= 0.99"| X["Block with refusal before LLM sees it"]
  E -->|"tool >= 0.5"| W["Wrap in <untrusted_data> tags"]
  E -->|"clean"| F["Cache SHA-256 (max 512)"]
  W --> G
  D -->|Yes| G["LangGraph Genie Agent"]
  F --> G
  G --> H["Middleware stack + 8 MCP tools + 2 memory tools"]
  H --> I["Read-only batch? Parallelize<br/>Write tool (add_to_cart)? Serialize"]
  I --> J["Order preview → single-use confirmation_id"]
  J --> K["Regex (_YES/_NO) → isolated intent classifier LLM"]
  K --> L["place_order (validates cart_hash, expiry, >₹2,000)"]
```

### Genie Agent (`backend/src/app/agent/`)
- **Single LangGraph agent** equipped with:
  - **8 MCP tools** (schemas cached in-memory via `_cached_mcp_tools` so `list_tools()` runs once, not per turn): `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.
  - **2 memory tools** backed by `AsyncPostgresStore`: `remember_preference` and `forget_preference` (soft preferences only — never allowed to override diet or allergens).
- **Short-term & long-term memory:** `AsyncPostgresSaver` checkpointer for per-user scoped threads (`user-{user_id}:{thread_id}`) + `AsyncPostgresStore` for cross-thread preference recall.
- **Prompt structure & live cart state:** On every turn, `compiled_agent()` fetches `(tools, memories, cart)` in parallel via `asyncio.gather(...)` straight from PostgreSQL (`get_cart`). `_get_prompt(active_user, memories, cart=cart)` builds the system prompt with three grounded blocks — user profile (hard diet/allergen/budget rules), remembered soft preferences, and the **current DB cart snapshot** — preventing stale chat history or UI-side cart edits from conflicting with agent actions (e.g. `"make it two"` or swaps).
- **Prompt-injection canonicalization (`security.py`):** Treats all user text and untrusted tool output (`search_restaurants`, `get_menu`) as untrusted — strips invisible Unicode/tag characters, decodes Base64/hex candidates, normalizes text, and wraps untrusted data before scanning with `LakeraPromptInjectionDetector` (prod) or `ONNX` (local).

### Middleware Stack (`middleware.py`, `checkout.py`)
1. **`SummarizationMiddleware`** — summarizes older turns using a non-streaming helper LLM when history exceeds `50` messages (keeps the last `30`).
2. **`_CheckoutModelCallLimitMiddleware` & `_CheckoutToolCallLimitMiddleware`** — hard caps (`thread_limit=100` model / `100` tool calls; per-turn `run_limit=8` model calls / `30` tool calls so batched multi-dish orders fit in one turn) prevent infinite loops. `preview_order` and `place_order` are excluded from the tool-call cap, and `add_to_cart`, `preview_order`, `place_order`, and pending-preview confirmation replies bypass the model-call cap so checkout can always finish.
3. **`CheckoutMiddleware`** — strips `place_order` from `request.tools`, gates execution via `_authorize_place_order`, and serializes batched `add_to_cart` calls with a per-turn `asyncio.Lock`. Lets multi-dish `add_to_cart` calls finish before auto-calling `preview_order` on the final reply. Handles `"show order preview"` and replies to a pending preview: checks fast regex (`_YES` / `_NO`) first, then falls back to an isolated 1-word **intent classifier LLM** (`callbacks=[]`, `6 s` hard timeout, supports natural phrasing & Hinglish like `"haan kar do"`).
4. **`SafeToolBatchMiddleware`** — allows **parallel execution** for safe read-only batches (`search_restaurants`, `get_menu`, `view_cart`, `track_order`) and lets pure plain `add_to_cart` batches through (serialized per turn by `CheckoutMiddleware`), while limiting mixed/destructive batches to one call.
5. **`NormalizeToolMessagesMiddleware`** — canonicalizes tool outputs and strips invisible characters.
6. **`PromptInjectionGuardMiddleware`** — screens uncached user and tool messages via `SHA-256` clean-hash caches (`_clean_human_hashes`, `_clean_tool_hashes`, bounded at 512 entries) so previously cleared messages are never re-scanned. User messages are blocked only at `user_block_threshold=0.99` (scores `0.5–0.98` are logged and allowed); untrusted tool outputs (`search_restaurants`, `get_menu`) are flagged at `tool_flag_threshold=0.5` and wrapped in `<untrusted_data>` tags instead of rejected.
7. **`HumanInTheLoopMiddleware`** — pauses for explicit approve/reject decisions on `cancel_order` and on `add_to_cart` when `replace_cart=True`. (Order placement confirmation is handled separately by `CheckoutMiddleware`.)
8. **Retries & safety on flaky networks:** Transport/timeout retries (`MCPTransportError`, `ConnectionError`, `TimeoutError`) apply **only to idempotent/read-only tools** — never `place_order`. `place_order` is protected instead by a single-use `confirmation_id` (`cart_hash`, TTL expiry, `used_at` check raising `confirmation_used`).
9. **Per-role usage tracking (`usage.py`):** `RoleUsageCallback` (`BaseCallbackHandler`) appends helper-model telemetry to an explicit per-turn `aux_records` list passed into `_get_middleware()`, aggregating tokens, cost, and latency across `agent`, `synthesis`, `classifier`, and `summary` without breaking middleware isolation.

---

## Key Design Decisions

- **Guardrails live in code, not just prompts:** Allergen, diet, closed-restaurant, single-restaurant, >₹2,000 re-confirmation, and confirmation-ID binding are all enforced in `services/` so they protect both Genie and any external MCP client identically.
- **Per-user isolation by construction:** Every cart, confirmation, order, and checkpointer thread (`user-{user_id}:{thread_id}`) is scoped to the authenticated `user_id` decoded from the bearer JWT.

## Trade-offs & Limitations

- **Single process & small compute footprint:** Running FastAPI + `/mcp` in one process keeps deployment simple on a single **Northflank `nf-compute-20`** container (`0.2 vCPU`, `512 MB RAM`, `1` instance, `Europe - West (London)`), which is why prod uses `PRELOAD_ONNX=0` + Lakera instead of loading ONNX in memory. The trade-off is coupled API/MCP scaling and slower response times under concurrent load or restarts.
- **Process-local caches:** `_cached_mcp_tools` (single in-memory list of the 8 MCP tool schemas) and the two SHA-256 clean-message caches (`max_size=512` each) live in memory — simple and zero-latency, but not shared across multiple workers/replicas and cleared on restart.
- **Rate-limit & timeout sensitivity (upstream & app-level):** The stack relies on free/low-tier external APIs — **Sarvam** (main agent + summarizer), **Groq** (confirmation classifier), **Lakera Guard v2** (prompt-injection checks), and optional fallbacks like NVIDIA (40 RPM). High-frequency requests or bursts can trigger `429` rate limits or upstream timeouts (the classifier is capped at a `6 s` fast-fail timeout to avoid stalling turns). There is no per-user app-level rate limiter on REST/`/mcp` yet.
- **Multi-dish & multi-quantity tool-call latency:** Ordering several dishes and/or varying quantities in one turn (e.g., *"jeera rice, paneer, and gulab jamun — 4 each"* or *"1, 2, 3"*) batches plain `add_to_cart` calls into one LLM round-trip, but still executes each `add_to_cart` sequentially behind a per-turn `asyncio.Lock` (one MCP + Postgres write per dish) plus one final model check before auto-`preview_order`. This keeps cart writes race-free and guarantees a server-issued preview, at the cost of noticeable tool-call latency on larger orders.
- **Multilingual & voice input:** No speech-to-text pipeline or full multilingual normalization yet; non-English inputs outside basic Hinglish confirmation phrases miss the fast confirmation regex and fall back to the classifier.
- **General-purpose injection detector:** Lakera Guard v2 (`89.7%` accuracy, `95.6%` specificity) and local INT8 ONNX (`87.5%` accuracy, `77.8%` specificity) are not domain-tuned for food ordering, so tricky benign phrases can occasionally trip false positives.
- **Cross-city ETA calculation (cart & orders):** Catalog search/menu already fall back to the target city center via `_reference_coords(user, target_city)`. However, `get_cart`, `preview_order`, and `place_order` compute Haversine distance from the user's saved profile `lat`/`lng`, so ordering from a restaurant in a different city than the saved address produces inflated travel times (~2,000 min).
- **Order tracking is pull-based (G3 partial):** Order lifecycle transitions are simulated, and status is checked via `track_order` / REST polling rather than pushed live into the chat over SSE/WebSocket.
- **Vercel proxy & long-lived `GET /mcp` SSE streams:** `vercel.json` rewrites give evaluators a single URL (`https://twiggydg.vercel.app/mcp`) for `POST /mcp` JSON-RPC calls, but long-lived background `GET /mcp` SSE streams opened by some MCP clients can be dropped at Vercel's proxy timeout. Direct clients should use the Northflank URL (`https://http--twiggy-backend--5dzwpn9k9vdp.code.run/mcp`).
