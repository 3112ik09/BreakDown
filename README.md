# BreakDown

**Scan an everyday object, open it up in 3D, and talk to it to learn how it works — in English, Hindi, or Hinglish.**

Built for the **Sarvam Year-End Hackathon** (track: *Learn a New Skill*), designed mobile-first (`390 × 844` portrait) and desktop-ready for Class 8–12 students in India.

> This idea grew out of my earlier project, RebuildIt.

---

## What Works Today (Stage 1)
- **Scan & Home UI:** Camera / snapshot upload entry with confirmation and honest unsupported-object flow (currently using local mock matching; Stage 3 connects Sarvam Vision + real-time multi-agent 3D breakdown).
- **Interactive 3D Click Ballpoint Pen:**
  - Procedural 3D parts built in code with zero external CDN assets (100% local procedural studio lighting).
  - **Whole / Exploded / Solid Half-Section Cutaway** views.
  - **Tap any part** for material, job, and hand-written science facts in English, Hindi, and Hinglish.
  - **Slow-motion Working Mode (`1×`, `½×`, `¼×`)** with force/rotation physics arrows.
  - **Remove-a-Part Experiment:** Remove the return spring (or ratchet cam), predict what will happen, and watch the pen fail to retract in 3D.
- **Voice-Controls-3D Prototype (Phase A — Local / ₹0):**
  - Unified 10-action dispatcher shared by touch buttons and voice (`show_part`, `explode`, `assemble`, `cut_in_half`, `close_cut`, `play_working`, `pause`, `remove_part`, `restore_part`, `change_language`).
  - Browser SpeechRecognition + TTS + local EN/HI/Hinglish intent matcher while we tune the UX before flipping to Sarvam AI.

## Planned Sarvam AI Integration (Stages 2–3)
- **Live Voice & Dictation:** `sarvam-conv-ai-sdk/browser` (fallback: `saaras:v4` → `sarvam-105b` → `bulbul:v4-flash`)
- **Voice → 3D Action Routing:** `sarvam-prism` (`POST /v2/systemone`)
- **Object Recognition & Real-Time BOM:** `clef` (`POST /v2/systemone`) + Sarvam Chat Completion V2 multimodal vision (`gemma4` / `glm5.3-flash`)
- **Extra Indian Languages:** `mayura:v1` / `sarvam-translate:v1`

## Run Locally
```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` when switching from local mode to Sarvam AI. Never commit `.env`.

## Unfinished / Upcoming
- Stage 2: Backend server + Sarvam Voice Agent + `sarvam-prism` 30-phrase test suite
- Stage 3: Real-time camera scan → Vision BOM agent → Parametric 3D generator
- Stage 4: Verified LED Torch & Ceiling Fan (with electrical safety banner)
- Stage 5: Android performance polish, extra Indian languages, deployment & 60-second demo
