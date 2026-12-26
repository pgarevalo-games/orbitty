<p align="center">
  <img src="assets/social-preview.png" alt="Orbitty — Orbital Mechanics Lab" width="680" />
</p>

# Orbitty

**Orbitty** is a zero-dependency interactive orbital mechanics simulator and learning lab built with HTML5 Canvas, RK4 physics integration, and procedural Web Audio — playable directly at **[https://games.pgarevalo.com/orbitty/](https://games.pgarevalo.com/orbitty/)**.

## Features

- **4 Age Brackets (5–7, 8–10, 11–13, 14+):** Dynamically scales vocabulary, orbital tolerances, flight path previews, formulas, and thruster controls.
- **4 Play Modes:** Free Sandbox (Terran, Ringed Giant, Binary Stars + custom moons), Guided Challenge (5 progressive missions from circularization to Hohmann transfers, lunar flybys, and deep-space escape), Timed Precision Drill, and visual Quiz & Mastery.
- **Bilingual (`ES / EN`):** Instant zero-reset language switching synced across the `pgarevalo-games` hub (`pgarevalo_games_lang`), with `?lang=es|en` and automatic browser language detection.
- **Mobile PWA Ready:** Installable home-screen shortcut on Android and iOS (`manifest.webmanifest`, service worker offline caching, safe-area insets, and browser-only hub back link).
- **Shared Analytics:** Inherits GA4 gameplay and usability events via `/assets/analytics.js` on `games.pgarevalo.com`.

## Running Locally

Open `index.html` over any local HTTP server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.
