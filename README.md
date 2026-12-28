# Duskbound: Citadel of Embers

**v0.4.0 — Iron Pacts**

An original single-player fantasy roguelike deckbuilder built in HTML, CSS and JavaScript. No server, dependency installation, account, LLM or network connection is required to play.

## Play

**Windows (recommended):** Download `Duskbound.exe` from the latest GitHub release and double-click it. Your default browser opens automatically at http://127.0.0.1:8769. The executable contains every game asset and Python; no installation, internet, or Ollama is required. Keep its console open while playing; close it to stop. If Windows SmartScreen warns about an unsigned application, verify the release checksums and publisher/source before deciding whether to run.

**Important:** Close the previous launcher first. Existing local-server saves retain their old map, deck, and living recruited companions; companions already at zero HP are permanently retired. New elite encounters use the dedicated roster; any old in-progress encounter is retained. Begin a **new expedition** to roll a fresh pair of contracts, independently of the world seed. Use the same browser/profile and launcher address for saved runs. Portable ZIP `file://` saves are stored separately.

**Portable:** Extract the ZIP and open `index.html`, or clone this repository. Run `python launch.py` from the source directory to launch the same local game.

## Campaign

- Six playable champions: Vela the Brasswarden, Orren the Glass Oracle, Nymm the Thornspeaker, Irix the Moth Saint, Brann the Iron Kiln and Selka the Red Apothecary. Each has a 13-card starting deck, unique playstyle and signature passive.
- 39 original illustrated cards, six enemy types, multi-enemy encounters, three dedicated elite monsters (Ashen Justiciar, Veil Matriarch, Obsidian Colossus) and the Sunless Regent.
- Sixteen stages with three opening chambers, irregular branching and converging routes, and the Regent at the top. Each numeric or text seed reproduces map topology, events, encounters and rewards for the same decisions. Leave the seed empty for a new randomized run or use the reroll button.
- Eight room types: Chamber, Event, Elite, Sanctum, Bazaar, Relic Vault, Eclipse Loom and Regent. The Loom appears exactly once on each newly generated map, revealing four mutually exclusive fate-changing options. Eighteen branching events with costs, outcomes and seeded risks. Acquired cards and relics are shown in dismissible, saved item reveals.
- Start alone. Two companion contracts drawn independently from 12 objectives and revealed only after beginning the expedition; earn up to two of four original companions by completing them. Track progress on the map or in Contracts. Contracts are more demanding; earned companions join at the beginning of the next battle, never during the current one. Living companions retain their exact health between fights and can be healed by cards or Sanctums. If a companion falls, it is permanently lost for that expedition.
- Sanctums offer Rest, Temper, Attune or Purge. Nine original relics, including the exclusive Eclipse Sigil. More demanding encounters, stronger elites, and enemy attacks that intensify with prolonged combat.
- Cinematic shared battlefield with animated independently moving sprites, card trails/impact effects, action sounds, companion action previews, blue Guard-protected HP bars and explanations when hovering statuses. Short, dry, level-matched sound effects are bundled locally; no fanfare or stacking. Toggle sound using the musical-note button or adjust volume in the field guide. No online requests or soundtrack required.
- Local save/resume. Starting a new expedition replaces the previous save only after confirmation.

## Controls

Select a champion. Optionally enter a world seed. Scroll the atlas vertically to explore, or use Current chamber and Regent to jump between the active floor and summit. Choose a glowing chamber and ascend the connected route. **Drag** a card onto a legal target; attacks go to foes, pure support cards go to the hero or living companions, utility cards go to the hero. All-enemy attacks still require dropping onto an enemy. Invalid drops, clicks and number keys never cast a card or spend Aether. End Turn activates companions and enemies, then draws a fresh five-card hand. The deck, contracts and journal are available in the top navigation.

## Development

```sh
node --test tests/engine.test.cjs
node --check app.js && node --check game.js
python -m unittest discover -s tests -p 'test_*.py'
```

Browser smoke test:

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
```

`game.js` contains the independent deterministic game engine; `app.js` handles UI and local storage. All artwork is embedded as compact WebP assets in `art.js`, `cards-art.js`, `sprites.js`, `elite-art.js` and `world-art.js`. Generated audio cues are bundled in `sound-bank.js`; `sound.js` manages locally played, muteable effects. The assets and game content were created specifically for this project.

## Scope

This is an original deckbuilding game in the roguelike genre, with its own rules, story, characters, cards, maps and interface. The first act is now a seeded, sixteen-stage expedition. More acts, extensive playtesting and balance passes, additional enemies and dedicated frame-by-frame skeletal animation remain future work.
