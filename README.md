# Duskbound: Citadel of Embers

**v0.2.0 — Party & the Ember Citadel**

An original single-player fantasy roguelike deckbuilder built in HTML, CSS and JavaScript. No server, dependency installation, account, LLM or network connection is required to play.

## Play

**Windows (recommended):** Download `Duskbound.exe` from the latest GitHub release and double-click it. Your default browser opens automatically at http://127.0.0.1:8769. The executable contains all game files and Python; no installation, internet, or Ollama is required. Keep its small console window open while playing; close it to stop. If Windows SmartScreen displays an unsigned-app warning, verify the release checksums and publisher/source before deciding whether to run it.

Your run is stored in the browser's local storage at the fixed launcher address. Use the same browser/profile and address on future launches. Saves made in the previous ZIP's `file://` page are not automatically transferred to the local-server address. Close the previous launcher before running the new executable. Older local-server saves are migrated and gain two default companions; start a new expedition to get the larger map and expanded starter deck.

**Portable alternative:** Download the release ZIP, extract it, and open `index.html`. Alternatively clone the repository. Use `python launch.py` from the source directory to launch the same local game if you have Python installed.

## Game features

- Six playable champions: Vela the Brasswarden, Orren the Glass Oracle, Nymm the Thornspeaker, Irix the Moth Saint, Brann the Iron Kiln and Selka the Red Apothecary. Each has a thirteen-card starting deck, unique playstyle and signature passive.
- 39 original cards with distinct artwork, six original enemy types, multiple-enemy encounters, elite squads and the Sunless Regent boss.
- Turn-based card battles: Aether, draw/discard piles, target selection, guard, Might, Focus, Venom, Scorch and Frailty.
- Sixteen branching chambers on five lanes (76 route nodes); procedurally shuffled route and seeded encounter and reward selection. Skirmishes, elites, rest/upgrade sanctums, bazaars and relic vaults.
- Earn embers, choose card rewards, purchase cards, collect relics and improve your deck as you progress.
- Four selectable companions; recruit two to fight alongside you. Target any living party member with support cards. Companions act automatically on End Turn.
- Full-body original combat sprites, card illustrations, room backgrounds, viewport-fit layout, drag-and-drop feedback, reduced-motion support and keyboard shortcuts.
- Local save/resume. Starting a new expedition replaces the previous save only after confirmation.

## Controls

Choose a champion and two companions, then begin an expedition. Select a connected chamber. Drag an affordable attack card onto an opponent or a support card onto your hero or an ally. Legal targets glow; invalid drops return the card for free. Click a card or press 1–0 to quick-cast (attack the selected enemy or support yourself). End Turn activates companions, resolves enemies, then draws a fresh five-card hand. The deck and journal are available in the top navigation.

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

`game.js` contains the independent deterministic game engine; `app.js` handles UI and local storage. All artwork is embedded as compact WebP assets in `art.js`, `cards-art.js`, and `sprites.js`. The assets and game content were created specifically for this project.

## Scope

This is an original deckbuilding game in the roguelike genre. It is an sixteen-chamber expedition with original rules and visual identity, not a reconstruction of another game's characters, assets, levels, cards, or interface. Balance, multi-act campaigns, more enemies/cards, further character classes and full sprite animation are future work. There is no music or sound in this build.
