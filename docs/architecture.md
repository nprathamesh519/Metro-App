# MetroMitra AI — Architecture (Phase 3)

## Overview

MetroMitra AI combines a deterministic Pune Metro route engine over verified `punemetrorail.org` network data with Gemini multimodal vision and native function calling.

## Transit Intelligence (`data/` & `server/src/services/`)

- `data/pune-metro.json` & `data/transit-manifest.json` — Verified Purple Line (14 stations) and Aqua Line (16 stations), sharing the `District Court` interchange (29 unique stations: 28 operational, 1 non-operational `Range Hill` under construction). Timetables, fares, walking distances, and live lift statuses are intentionally omitted because no live official feed is connected.
- `server/src/services/transitRepository.ts` — Loads and indexes verified lines, stations, aliases, and operational neighbors.
- `server/src/services/routeEngine.ts` — Deterministic Dijkstra graph minimizing interchanges then stop count, skipping non-operational `Range Hill` for through-trains while blocking direct boarding/alighting there.
- `server/src/services/transitTools.ts` — Strictly allowlisted, Zod-validated Gemini function-calling tools: `getStationInfo`, `calculateRoute`, `getAccessibilityInfo`, `getJourneyContext`, and `recoverJourney`.
- `server/src/services/evidenceValidator.ts` — Validates `VERIFIED` claims against loaded dataset refs and executed tool `sourceRef`s, downgrading unsupported claims to `UNCONFIRMED`.
- `server/src/routes/transit.ts` — `GET /api/stations`, `GET /api/stations/:id`, `POST /api/journey/plan`, `POST /api/journey/recover`.

## Frontend Modules (`client/src/`)

- `JourneyPlannerPage` (`/journey-planner`) — Searchable station selectors, swap, deterministic route visualization, accessibility notes, data source attribution, Start Journey persistence, and manual current station selection.
- `JourneyRecoveryPage` (`/journey-recovery`) — Missed-stop / wrong-route / disruption recovery using the deterministic route engine + Gemini multilingual recovery explanation.
- `AiGuidanceCards` — Structured evidence-first cards, SpeechSynthesis playback, and expandable **"How MetroMitra helped you"** transparency panel displaying actual preferences, executed tools, and unknown items.
