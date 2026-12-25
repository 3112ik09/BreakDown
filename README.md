# BreakDown

**Scan an everyday object, open it up in 3D, and talk to it to learn how it works — in English, Hindi, or Hinglish.**

Built for the **Sarvam Year-End Hackathon** (track: *Learn a New Skill*), designed mobile-first (`390 × 844` portrait) and desktop-ready for Class 8–12 students in India.

> This idea grew out of my earlier project, RebuildIt.

---

## What works today

- **Three interactive 3D objects**, each with an exploded view, a solid half-section cutaway, a slow-motion working cycle, and a "remove a part and see what breaks" experiment:
  - **Click Ballpoint Pen** — 8 procedural parts; remove the spring and the tip stops retracting.
  - **Torch** — cutaway casing and glowing filament bulb; remove the switch and the circuit breaks.
  - **Ceiling Fan** — cutaway rotor with an electrical-safety banner (*"Open it here, not at home"*); remove the capacitor and it hums without starting.
- **One action contract for every input.** Touch buttons and voice both go through a single ten-action dispatcher (`show_part`, `explode`, `assemble`, `cut_in_half`, `close_cut`, `play_working`, `pause`, `remove_part`, `restore_part`, `change_language`). Part ids are validated against the active object before anything moves.
- **Voice that operates the machine, powered by Sarvam.** Speak a command or a question and the pipeline below runs it.
- **English / Hindi / Hinglish everywhere**, with technical terms (spring, capacitor, filament, nib) kept in English so students can look them up.
- **Mobile-first, flat "repair manual" UI** — marigold background, near-black ink, the 3D object as the hero. (The pen viewer uses this look today; the scan/torch/fan screens are being migrated.)

## How the voice pipeline works

A dev-only API server holds the Sarvam key and makes every Sarvam call — the key never reaches the browser.

| Step | Sarvam model |
|---|---|
| Speech → text (auto-detects the language) | `saaras:v4` |
| Text → a single validated action + part id | `sarvam-105b` |
| Translation when needed | `mayura:v1` |
| Spoken reply (Ishita voice) | `bulbul:v4-flash` |

The model may only return an action id and a part id from the fixed set, and the server verifies both before the scene changes.

## Stack

Vite 6 · React 19 · TypeScript · Three.js via React Three Fiber · `@react-three/drei` · Zustand · Tailwind v4 · oxlint · vitest. All runtime assets (environment, fonts, models) are local — no CDN needed for a demo.

## Run locally

```bash
npm install
cp .env.example .env    # add your SARVAM_API_KEY (server-only — never commit .env)
npm run dev
```

Set `AI_PROVIDER=mock` in `.env` to develop and run tests offline with canned replies, so repeated runs cost nothing.

Verify a change with:

```bash
npx tsc -b && npx vite build && npx oxlint && npx vitest run
```

## Deploy

One process serves the built client and the `/api` voice backend from the same origin, so the Sarvam key never reaches the browser.

```bash
npm run build     # bundles the client into dist/
npm start         # serves dist/ + /api on $PORT (default 8080)
```

Set `SARVAM_API_KEY` (and optionally `SARVAM_SPEAKER`) in the host's environment — not in the image. A `Dockerfile` is included for any container host (Render, Railway, Fly.io, Cloud Run); the host's injected `PORT` is used automatically.

## Known limitations / upcoming

- The flat "repair manual" restyle is live on the pen viewer; the scan, torch and fan screens are still being migrated.
- Full proof pass (end-to-end core-flow tests, production-build run, cross-browser check) is in progress.
- Deployment, more Indian languages, and a 60-second demo to follow.
