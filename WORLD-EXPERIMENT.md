# jackh.fun World — experiment

Purpose: validate whether Bruno Simon's MIT-licensed folio-2025 engine can support an original games-first interactive world. Keep upstream main intact. No changes to Jackhfun production, DNS, games, subscriptions or saves. Retain license.md and audit individual assets before public reuse.

## Baseline
- Separate Vercel Hobby project; preview only; no custom domain or production promotion.
- Build with npm install --force and npm run build; dist output. Leave VITE_SERVER_URL and VITE_ANALYTICS_TAG unset. No production secrets or paid infrastructure.
- Test initial loading, controls, rendering, collision, touch support and network requests. Inspect build output and asset sizes.

## Reuse hypothesis
Retain Game, Ticker, Rendering, Physics, PhysicsVehicle, View, Inputs, ResourcesLoader, World, Objects, Zones and InteractivePoints initially. Area subclasses bind to named GLB scene objects; retain terrain and asset pipeline while prototyping. ProjectsArea already opens external URLs. Replace Bruno-specific branding, career, projects, assets and achievement copy; verify any hard-coded assumptions before removing areas.

## First playable proof
A small original railway-themed interactive destination with a clearly labelled DailyTTD portal (verify real game URL first). Avoid cloning Bruno's portfolio identity. Preserve direct access to games outside 3D. Test keyboard and touch, performance, restart and navigation. Use original/procedural assets where practical. Show preview to Jack before any domain or production changes.

Status: source review only; no runtime validation yet.
