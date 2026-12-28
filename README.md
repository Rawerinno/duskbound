# Duskbound: Citadel of Embers

**v0.1.1 — One-click Windows launcher**

An original single-player fantasy roguelike deckbuilder built in HTML, CSS and JavaScript. No server, dependency installation, account, LLM or network connection is required to play.

## Play

**Windows (recommended):** Download `Duskbound.exe` from the latest GitHub release and double-click it. Your default browser opens automatically at http://127.0.0.1:8769. The executable contains all game files and Python; no installation, internet, or Ollama is required. Keep its small console window open while playing; close it to stop. If Windows SmartScreen displays an unsigned-app warning, verify the release checksums and publisher/source before deciding whether to run it.

Your run is stored in the browser's local storage at the fixed launcher address. Use the same browser/profile and address on future launches. Saves made in the previous ZIP's `file://` page are not automatically transferred to the local-server address. The game rules and save format are unchanged.

**Portable alternative:** Download the release ZIP, extract it, and open `index.html`. Alternatively clone the repository. Use `python launch.py` from the source directory to launch the same local game if you have Python installed.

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
python -m unittest discover -s tests -p 'test_*.py'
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
