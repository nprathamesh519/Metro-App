# MetroMitra AI — Multi-Provider AI Fallback & Automatic Failover Guide

## 1. Architecture Overview

MetroMitra AI uses a centralized server-side failover layer under `server/src/services/ai/` behind `GoogleGeminiService`:

```
Passenger Request (/api/ai/*, /api/reports/generate, /api/indoor/assist, /api/emergency/assist)
   │
   ▼
AiRequestRouter (Capability Check: text, JSON schema, function calling, image/OCR, audio)
   │
   ▼
AiFallbackEngine (Sequential Failover + Retries + Timeouts + Response Validation)
   ├── Slot 1: Google Gemini Key 1 (or Vertex AI ADC)
   ├── Slot 2: Google Gemini Key 2
   ├── Slot 3: Google Gemini Key 3
   ├── Slot 4: Google Gemini Key 4
   ├── Slot 5: Groq
   ├── Slot 6: Cloudflare Workers AI
   ├── Slot 7: OpenRouter
   └── Slot 8: Deterministic RouteEngine / RecoveryEngine / EmergencyService Fallback
```

Key design principles:
- **Zero manual switching for passengers**: Failover happens automatically inside the backend.
- **No silent capability downgrades**: Image OCR and Audio requests are never routed to text-only models.
- **Strict data integrity**: Every structured response is parsed and verified with Zod (`shared/aiSchemas.ts`) and evidence rules (`server/src/services/evidenceValidator.ts`), while `RouteEngine` and `data/pune-metro.json` remain authoritative.

---

## 2. Gemini API Key Configuration

1. Obtain keys from Google AI Studio (`https://aistudio.google.com`) or configure Vertex AI Application Default Credentials.
2. Add keys to your local `.env` (never commit `.env` or expose keys via `VITE_*` variables):
   - `GEMINI_API_KEY_1` (or legacy `GEMINI_API_KEY`)
   - Optional secondary keys: `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, `GEMINI_API_KEY_4`
   - Model name: `GEMINI_MODEL=gemini-4-hydrogen` (or another supported Gemini model ID).
3. **Important Quota Policy Note**: Multiple keys in the same Google Cloud project share project-level rate limits and quotas. Extra key slots improve resilience across valid project credentials, not quota evasion.

---

## 3. Groq API Setup

1. Create an API key at `https://console.groq.com/keys`.
2. Set in `.env`:
   ```env
   GROQ_API_KEY=your_groq_key
   GROQ_MODEL=llama-3.3-70b-versatile
   ```
3. Groq uses the official Chat Completions endpoint (`https://api.groq.com/openai/v1/chat/completions`) and supports text generation, JSON responses, multilingual responses, and OpenAI-style function calling for compatible Llama/Mixtral/Qwen models.

---

## 4. Cloudflare Workers AI Setup

1. Retrieve your Cloudflare Account ID and create a Workers AI API Token at `https://dash.cloudflare.com`.
2. Set in `.env`:
   ```env
   CLOUDFLARE_ACCOUNT_ID=your_account_id
   CLOUDFLARE_API_TOKEN=your_workers_ai_token
   CLOUDFLARE_MODEL=@cf/meta/llama-3.3-70b-instruct-fp8-fast
   ```
3. Cloudflare uses `https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/run/{model}` and serves structured JSON and multilingual text generation cleanly.

---

## 5. OpenRouter Setup

1. Generate an API key at `https://openrouter.ai/keys`.
2. Configure your preferred free or paid model ID:
   ```env
   OPENROUTER_API_KEY=your_openrouter_key
   OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free
   ```
3. `AiCapabilityManager` inspects the configured model identifier conservatively and does **not** assume free text models support image OCR or audio input.

---

## 6. Environment Variable Reference

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_FALLBACK_ENABLED` | `true` | Enable automatic sequential provider failover |
| `AI_PROVIDER_PRIORITY` | `gemini_1,gemini_2,gemini_3,gemini_4,groq,cloudflare,openrouter` | Configurable failover priority order |
| `AI_PROVIDER_TIMEOUT_MS` | `20000` | Per-provider HTTP/SDK request timeout |
| `AI_MAX_RETRIES_PER_PROVIDER` | `2` | Retries per provider on transient 5xx/network errors |
| `AI_CIRCUIT_FAILURE_THRESHOLD` | `3` | Consecutive failures before opening circuit |
| `AI_CIRCUIT_COOLDOWN_MS` | `45000` | Milliseconds before a `HALF_OPEN` probe attempt |
| `AI_MAX_TOOL_CALLS` | `5` (or `GEMINI_MAX_TOOL_CALLS`) | Maximum agentic tool calls per assistant turn |
| `ADMIN_API_TOKEN` | _(unset)_ | Required Bearer/`x-admin-token` secret for `/api/admin/ai/providers/status` |

---

## 7. Provider Priority Configuration

Default sequence:
1. `gemini_1` -> `gemini_2` -> `gemini_3` -> `gemini_4`
2. `groq`
3. `cloudflare`
4. `openrouter`
5. Deterministic offline/server engines (`RouteEngine`, `RecoveryEngine`, `EmergencyService`)

To reorder providers without code changes, set `AI_PROVIDER_PRIORITY` in `.env` (for example: `groq,gemini_1,openrouter,cloudflare`). Unconfigured slots are skipped safely and never appear available.

---

## 8. How Automatic Failover Works

1. Request validated at route level with Zod (`shared/aiSchemas.ts`).
2. `AiRequestRouter` identifies required capabilities (for example `image_understanding` + `ocr_visual` for Visual Navigator).
3. `AiFallbackEngine` iterates configured providers matching those capabilities whose circuit breaker allows attempts.
4. Each attempt runs with `AbortController` timeouts, request deadline enforcement, and Zod output validation.
5. On failure, `AiRetryManager` applies exponential backoff with jitter only for safe transient errors, otherwise switches immediately to the next eligible slot.
6. If all providers fail, deterministic route/recovery/emergency engines respond without crashing.

---

## 9. Error Handling

| Category | Triggers | Behavior |
| --- | --- | --- |
| **Rate Limit** | HTTP `429`, quota errors | Honors `Retry-After` header, opens slot cooldown, switches immediately |
| **Authentication** | HTTP `401`, `402`, `403` | Marks credential unhealthy in circuit breaker, zero continuous retries, switches provider |
| **Temporary Server** | HTTP `500`, `502`, `503`, `504` | Limited retries with jitter within budget, then fails over |
| **Network / Timeout** | Timeout, DNS, `ECONNRESET` | Timed out cleanly via `AbortController`, switches if unavailable |
| **Invalid Response** | Empty string, malformed JSON, Zod failure | Rejected strictly before reaching UI, fails over to next provider |
| **Bad Input / Cancel** | HTTP `400`, caller disconnect | Never spams fallback providers; cancels cleanly |

---

## 10. Circuit Breaker Behavior

Per-credential circuit breaker (`aiCircuitBreaker.ts`):
- **CLOSED**: Normal requests allowed.
- **OPEN**: Skips provider during cooldown (`AI_CIRCUIT_COOLDOWN_MS` or `Retry-After`) after `AI_CIRCUIT_FAILURE_THRESHOLD` consecutive failures or immediate rate/auth failure.
- **HALF_OPEN**: Permits **1** controlled health probe after cooldown expires (`halfOpenProbeInFlight` guard prevents concurrent retry storms). Success restores `CLOSED`; failure re-opens `OPEN`.
- *Process Scope Note*: Circuit-breaker state is stored in memory per Node.js process. If running multiple server replicas, swap `AiCircuitBreaker` storage for Redis to share state across instances.

---

## 11. Model Capability Configuration

`AiCapabilityManager` validates 8 capabilities before dispatch:
`text_generation`, `structured_json`, `function_calling`, `image_understanding`, `ocr_visual`, `audio_understanding`, `speech_generation`, and `multilingual_text`.

Multimodal image (`VisualNavigatorPage`) and audio (`AnnouncementInterpreterPage`) requests skip text-only models automatically and fall back to deterministic UI notices rather than fabricating analyses.

---

## 12. Security Guidelines & Admin Monitoring

- Keep **all** API keys strictly in server environment variables; never prefix keys with `VITE_`.
- Logs (`safeRequestLogger.ts` and `getSafeStartupWarnings()`) never print API keys, `Authorization` headers, or user media blobs.
- Internal monitoring endpoint:
  `GET /api/admin/ai/providers/status`
  Protected by `ADMIN_API_TOKEN` via `Authorization: Bearer <token>` or `x-admin-token` header using constant-time comparison. If `ADMIN_API_TOKEN` is unset, the endpoint returns `403 ADMIN_ENDPOINT_DISABLED`.

---

## 13. Testing Instructions

Run full offline unit & mocked multi-provider failover tests (no live keys needed):
```powershell
npm run build
npm test
```
Look at [multi-provider-failover.test.ts](file:///c:/Users/prath/OneDrive/Desktop/Metro%20App/tests/multi-provider-failover.test.ts) for all 14+ automated failover scenarios.

---

## 14. Deployment Instructions

1. Configure server environment secrets in your hosting platform (Cloud Run / Secret Manager / container env vars), including at least one primary Gemini key (`GEMINI_API_KEY_1`), optional fallback providers (`GROQ_API_KEY`, `CLOUDFLARE_*`, `OPENROUTER_API_KEY`), and `ADMIN_API_TOKEN`.
2. Build production bundles:
   ```bash
   npm ci
   npm run build
   ```
3. Start production server (`NODE_ENV=production` serves `dist/client` alongside `/api`):
   ```bash
   npm start
   ```

---

## 15. Troubleshooting

- **`503 GEMINI_NOT_CONFIGURED`**: No configured AI slot supports the requested task. Verify at least one API key in `.env` and check startup logs or `/api/admin/ai/providers/status`.
- **Fallback always hitting deterministic mode on images/audio**: Groq/Cloudflare/OpenRouter text models do not support vision/audio; ensure at least one Gemini slot is valid for multimodal analysis.
- **`403 ADMIN_ENDPOINT_DISABLED` on admin route**: Set a strong `ADMIN_API_TOKEN` on the server and pass it in `Authorization: Bearer <token>`.
