# Duskbound: Citadel of Embers

**v0.1.0 — First playable prototype**

An original single-player fantasy roguelike deckbuilder built in HTML, CSS and JavaScript. No server, dependency installation, account, LLM or network connection is required to play.

## Play

Download the latest release ZIP, extract it, and open `index.html` in a modern browser. Alternatively, clone this repository and open `index.html`. If your browser restricts local storage on local files, serve the repository with `python -m http.server 8080` and open http://localhost:8080.

## Game features

- Six playable champions: Vela the Brasswarden, Orren the Glass Oracle, Nymm the Thornspeaker, Irix the Moth Saint, Brann the Iron Kiln and Selka the Red Apothecary. Each has a ten-card starting deck, unique playstyle and signature passive.
- 31 original cards, six original enemy types, multiple-enemy encounters, elite squads and the Sunless Regent boss.
- Turn-based card battles: Aether, draw/discard piles, target selection, guard, Might, Focus, Venom, Scorch and Frailty.
- Eight branching chambers; procedurally shuffled route and seeded encounter and reward selection. Skirmishes, elites, rest/upgrade sanctums, bazaars and relic vaults.
- Earn embers, choose card rewards, purchase cards, collect relics and improve your deck as you progress.
- Original generated fantasy portraits and backgrounds, responsive layout, animated hover effects, combat feedback, reduced-motion support and keyboard shortcuts.
- Local save/resume. Starting a new expedition replaces the previous save only after confirmation.

## Controls

Choose a champion and begin an expedition. Select a connected chamber. During combat click an enemy to target it; click an affordable card (or press 1–0) to play it. End Turn passes control to enemies and draws a fresh five-card hand. The deck and journal are available in the top navigation.

## Development

```sh
node --test tests/engine.test.cjs
node --check app.js
node --check game.js
```

The browser smoke test uses Playwright; install it and Chromium if you want to run the test locally.

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
```

`game.js` contains the independent deterministic game engine; `app.js` handles UI and local storage. All artwork is embedded as compact WebP assets in `art.js`. The assets and game content were created specifically for this project.

## Scope

This is an original deckbuilding game in the roguelike genre. It is an initial eight-chamber expedition with original rules and visual identity, not a reconstruction of another game's characters, assets, levels, cards, or interface. Balance, multi-act campaigns, more enemies/cards, unique per-card illustrations and full sprite animation are future work. There is no music or sound in this build.
