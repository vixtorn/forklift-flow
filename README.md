# Forklift Flow

**A mobile-first 3D warehouse playable built with Three.js and TypeScript.**

Guide a forklift through a compact industrial warehouse, collect incoming crates, match them to storage slots, and earn enough cash to upgrade your vehicle. Deliver all nine crates to complete the shipment.

[**Play the live demo**](https://forklift-flow.vercel.app/) · [GitHub profile](https://github.com/vixtorn)

<p align="center">
  <img src="docs/screenshots/warehouse.webp" width="180" alt="Warehouse and joystick tutorial at the start of a shipment" />
  <img src="docs/screenshots/cargo-pickup.webp" width="180" alt="Forklift carrying its first crate from the conveyor" />
  <img src="docs/screenshots/color-sorting.webp" width="180" alt="Partially filled storage rack after a successful color-matched delivery" />
  <img src="docs/screenshots/end-card.webp" width="180" alt="Branded completion screen after delivering all nine crates" />
</p>

## Gameplay

- **Drive:** drag the floating joystick on mobile; use WASD or the arrow keys on desktop.
- **Collect:** approach the waiting crate with the forks facing the conveyor pickup point.
- **Deliver:** follow the highlighted rack slot. Neutral crates fill the lower rows; red, green and blue crates match the top-row colors. Pickup and placement animate automatically when aligned.
- **Upgrade:** earn $10 per neutral crate and $20 per colored crate. Spend $30 at the upgrade station for faster movement and fork animations.
- **Complete:** deliver nine crates to unlock the branded end card and replay.

## Technical design

| Area | Implementation |
| --- | --- |
| Rendering | Three.js, WebGL, fixed orthographic camera and a capped device pixel ratio |
| Input | Pointer-captured floating joystick, keyboard fallback and cancellation handling |
| Gameplay | Deterministic shipment sequence, collision bounds, exclusive pickup/placement states, validated rack-slot commits and rollback |
| UI | Responsive 390:844 portrait stage, DOM HUD, world-space tutorial cues and feedback |
| Audio | Synthesized Web Audio effects for pickup, delivery, upgrade and completion; unlocked by user interaction |
| Lifecycle | Visibility-aware simulation, input reset, WebGL context loss/restoration handling and replay |

The warehouse and vehicles are built from procedural geometry rather than downloaded 3D models. The only runtime package dependency is **three**. The end card uses a lightweight WebP illustration.

## Run locally

Requirements: Node.js 24 (used for verification) and npm.

```bash
npm ci
npm run dev
```

Open the local URL displayed by Vite.

```bash
npm test        # deterministic gameplay logic checks
npm run build   # TypeScript validation and production assets
npm run preview # serve the production build locally
```

## Project structure

```text
src/
  game/     Forklift, conveyor, crates, rack, economy and warehouse
  input/    Virtual joystick
  audio/    Web Audio controller
  assets/   Branded end-card artwork
  main.ts   Scene setup, game loop, HUD and completion flow
  style.css Responsive stage and interface styling
tests/      Gameplay reliability tests
docs/
  screenshots/  Actual in-game captures (documentation only)
```

## Build and validation

The production build generates a static Vite site. The portfolio screenshots are not part of its runtime assets.

- Production JavaScript: approximately **568 kB** minified / **144 kB** gzip.
- Production output: approximately **605 kB** total (raw files).
- Automated logic tests: **3/3 passed**, covering economy, shipment sequence and rack-slot validation.
- Browser QA: full nine-crate completion and replay via joystick, with and without the speed upgrade; responsive smoke checks at 320×568, 360×800, 390×844, 430×932 and 1280×720.
- Browser playable demo; optional host-configured CTA. This repository does not claim certification for a specific ad network or a single-file MRAID export.
- Physical Android and iOS device testing remains outside the verified test coverage.

Built as a personal playable-ad portfolio project by **Emir Tayfun Duman**.
