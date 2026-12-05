# MetroMitra AI

**Multimodal Agentic AI for Intelligent, Accessible and Inclusive Urban Mobility**  
*Every Passenger. Every Language. Every Journey.*

Built for the **GDG Pune Build with Gemini Hackathon** (Urban Mobility Challenge).

---

## Current Status (Phase 3 — Transit Intelligence and Agentic AI)

### Implemented Features
- **Home (`/`)**: Branding, English/Marathi/Hindi selector, persisted journey context summary, module readiness, connectivity status, and Responsible AI summary.
- **Journey Planner (`/journey-planner`)**: Deterministic Dijkstra route planning over verified Pune Metro Purple Line & Aqua Line stations (`punemetrorail.org`), searchable station selectors, interchange highlighting at District Court, documented accessibility & dataset limitations, Start Journey persistence, and manual current station updates.
- **Journey Recovery (`/journey-recovery`)**: Missed-stop / wrong-route / disruption recovery computing a verified updated route plus multilingual Gemini explanation.
- **AI Visual Navigator (`/visual-navigator`)**: Mobile camera capture & upload, client-side compression, structured Gemini vision guidance, follow-ups, and browser voice read-aloud.
- **MetroMitra AI Assistant (`/assistant`)**: Gemini native function calling (`getStationInfo`, `calculateRoute`, `getAccessibilityInfo`, `getJourneyContext`, `recoverJourney`), optional image attachment, bounded conversation history, and expandable **"How MetroMitra helped you"** transparency log.
- **Passenger Preferences (`/preferences`)** & **About / Responsible AI (`/about`)**.

### Upcoming Features (Phase 4)
- Announcement Interpreter (`/announcement-interpreter`)
- Smart Assistance Card (`/assistance-card`)
- Accessibility Issue Reporting (`/report-issue`)

---

## Commands

```bash
npm install
npm run dev      # Express API (:3001) + Vite frontend (:5173)
npm test         # Automated unit & integration tests
npm run build    # Typecheck + production server & client build
npm start        # Unified production server on 0.0.0.0:$PORT
```
