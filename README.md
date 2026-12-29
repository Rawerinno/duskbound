# Duskbound: Citadel of Embers

**v0.14.0 — Curious Contraptions**

An original single-player fantasy roguelike deckbuilder built in HTML, CSS and JavaScript. No server, dependency installation, account, LLM or network connection is required to play.

### Curious Contraptions (v0.14.0)

- 50 new collectable relics, for a total of 174. Discover relic-driven builds around Strike, Guard and Skill cards, afflictions, long card chains, potions, critical turns and elite victories.
- Each new relic has its own original illustrated inventory icon. The battle HUD and expedition view make owned relics easier to inspect.
- Optional Relic Rush is selected before starting a new expedition, only for players who want to experiment more freely with the new collection. Normal campaign rules remain unchanged.
- Existing saves remain compatible; their route, deck, acquired relics and other state are preserved.

### Nightfall Menagerie (v0.13.0)
- 72 new champion-exclusive discoveries (12 each), bringing the deck catalogue to 275 cards. Original existing illustrations are reused by the new cards.
- 12 new hand-painted enemy designs: mimic, wax gargoyle, stained-glass spider, puppet, fungal crocodile, three-headed swamp choir, walking guillotine, mechanical broodmother, boiler fiend, crystal bishop, lunar medusa and eclipse hydra. 69 distinct foes overall.
- Veil/Vex removed. Brand adds Mark and Exposed, Disarm steals Might and adds Chill, Curse adds encounter-only Ashen Debt cards (max four active), Crush destroys Aegis before attacking, and Howl empowers the whole enemy group and exposes the hero.
- Persistent, dismissible receipts show actual card modifications and acquisitions, HP, embers, relics and potions after events, Regent rewards, bazaars and treasure vaults. Sanctum rites retain their dedicated before/after cards and vitality displays. Old saves migrate without restarting the run.


## Play

**Windows (recommended):** Download `Duskbound.exe` from the latest GitHub release and double-click it. Your default browser opens automatically at http://127.0.0.1:8769. The executable contains every game asset and Python; no installation, internet, or Ollama is required. Keep its console open while playing; close it to stop. If Windows SmartScreen warns about an unsigned application, verify the release checksums and publisher/source before deciding whether to run.

**Important:** Close the previous launcher first. Existing local-server saves retain their old map, deck, and living recruited companions; companions already at zero HP are recorded as fallen and can be revived at a Sanctum. Expeditions from before v0.5.0 start in Act I; v0.5.0 expeditions retain their act and in-progress encounter. Older saves receive an empty three-slot potion belt. Incomplete contracts carry their first-objective progress into the new two-stage structure. Begin a **new expedition** to roll a fresh pair of contracts, independently of the world seed. Use the same browser/profile and launcher address for saved runs. Portable ZIP `file://` saves are stored separately.

**Portable:** Extract the ZIP and open `index.html`, or clone this repository. Run `python launch.py` from the source directory to launch the same local game.

## Clarity and Consequence

- Combat cards prioritize clear, large effect numbers, icons and Aether cost. Rarity and targeting labels remain available outside combat; card descriptions are available on hover.
- Elite rooms automatically secure a non-owned relic at victory, with an acquisition reveal even if the card is skipped.
- 50 events, immediate deck transformations, upgraded cards, exchanged potions, sacrifices and three event-exclusive burden cards. No future battle pacts; queued legacy pacts are retired.
- Combat actors remain enlarged but are slightly shorter.

## Colossal Combat

- Playing a card keeps the surviving hand visible and smoothly recenters the fan; only newly drawn cards receive a deal animation.
- Champions, companions and every enemy silhouette are enlarged, with artwork allowed to extend beyond the combatant frame while health, intentions and card targets remain accessible.
- All ordinary events and five rare chambers offer consequential immediate choices; no empty pass choices.
- Sanctum rites use illustrated options and a result popup that shows the exact recovery, upgrade, removal, maximum HP increase or revived companion.
- The 57-foe bestiary, 203 cards, 124 relics and existing saves are retained.

## Menagerie of Dread

- 18 illustrated new foes spread across the five realms: 10 chamber enemies, 5 elite encounters and 3 summoned creatures.
- Older foes and Regents gain longer attack patterns. Flurry and Rend strike twice or three times; Shatter removes Guard before attacking; Siphon heals based on HP damage; Ward protects all foes; Veil reduces next-round draw; Fury increases attack power.
- Larger combat silhouettes, multi-hit previews, new effect colors and individually staggered idle animations.

## Campaign

- Six playable champions: Vela the Brasswarden, Orren the Glass Oracle, Nymm the Thornspeaker, Irix the Moth Saint, Brann the Iron Kiln and Selka the Red Apothecary. Each has a 13-card starting deck, unique playstyle and signature passive.
- 203 original cards, including 90 champion-exclusive additions and 57 different foes: 27 ordinary enemies, 19 elite monsters, five Regents, five summoned minions and Vharak the Rift Tyrant. A seeded encounter bag rotates ordinary lead monsters without repeats until the roster is exhausted. Regents enrage below half HP.
- 55 new universal cards: Aether debt, retained cards, exhaust, scaling multihits, Guard conversion, status harvest, execution, piercing, gold gambles and more. The Rat Duchess begins with five rats; the Bellfounder and Furnace Sovereign summon Kilnlings, the Bone Conductor taxes next-turn Aether, and the Ten-Metre King swings across the entire party. Act HP multipliers: 1.00/1.10/1.20/1.32/1.45; attack multipliers: 1.00/1.08/1.16/1.25/1.35, on top of the original base stats and floor scale.
- Five distinct acts with sixteen stages each (80 route chambers in a full expedition), three opening chambers per act, irregular branching routes and a unique Regent at each summit. Each numeric or text seed reproduces map topology, events, encounters and rewards for the same decisions. Leave the seed empty for a new randomized run or use the reroll button.
- Eight room types: Chamber, Event, Elite, Sanctum, Bazaar, Relic Vault, Eclipse Loom and Regent. One unique rare chamber appears on each map, with a different thematic event in each act. Fifty act-specific branching events with no pass options, deck transformations, duplicated cards, potion exchanges, upgrades, relics and burden cards. Acquired cards and relics are shown in dismissible, saved item reveals.
- **Rift invasion**: independent seeded 3% chance on entering any non-Regent chamber. Vharak replaces the room, scales by act and stage, changes attacks at half HP, and is immune to execution. Survive to claim 120+ embers, 18% maximum HP healing, an unowned rare relic (if available), a guaranteed potion and one of three upgraded rare cards. Map nodes retain their rift mark after victory; Regents are never replaced.
- **Combat polish**: per-impact HP and Guard snapshots, animated HP gauges, target-directed attack movement, particles, critical vitality, mitigation indicators, high-contrast color-coded intents and numbers, refreshed Aether and card HUD, and a distinct demonic arrival with a custom original sprite and softer audio cues. Reduced-motion mode is supported.
- Start alone. Two companion contracts drawn independently from 12 objectives and revealed only after beginning the expedition; earn up to two of four original companions by completing them. Track progress on the map or in Contracts. Each contract has two demanding objectives, both of which must be fulfilled; earned companions join at the beginning of the next battle, never during the current one. Living companions retain their exact health between fights and can be healed by cards or Sanctums. If a companion falls, it remains unavailable until you choose Rekindle at a Sanctum, reviving it at half maximum HP.
- Sanctums offer Rest, Temper, Attune, Purge or Rekindle. 124 relics with 43 distinct effect categories, including the exclusive Eclipse Sigil and twelve legendary Regent inheritances (choose exactly one of three after each of the first four Regents). Each inheritance also restores 30% of hero maximum HP and 40% of surviving companion maximum HP. More demanding encounters, stronger elites, and enemy attacks that intensify with prolonged combat.
- Cinematic shared battlefield with animated independently moving sprites, card trails/impact effects, action sounds, companion action previews, blue Guard-protected HP bars and explanations when hovering statuses. Short, dry, level-matched sound effects are bundled locally; level-matched with at most two quiet audio lanes. Toggle sound using the musical-note button or adjust volume in the field guide. No online requests or soundtrack required.
- Alchemy: three persistent slots, eight original illustrated potions, 35% drop chance in normal chambers, 65% after elites and guaranteed after super elites and non-final Regents. Drops fill an empty slot automatically or allow replacement from a full belt. Click a potion in the belt to choose a legal target or discard it; potions cost no Aether.
- Cinematic arena HUD: focused enemy intent glyphs, fanned on-screen hand, card lift on hover, curved targeting trail, and integrated Aether and relic indicators. Mobile uses a compact card grid.
- Unified damage: all direct attacks use Might, Guard, Aegis, Frailty, and Chill consistently. Focus and the separate spell-damage/Hex attack system are removed; existing magic-themed card artwork, Venom, Scorch, and other status effects remain. Old Focus is migrated into Might using the greater of the two previous values.
- Expanded loot and bazaars: buy relics alongside cards, find relics after 12% of normal fights, guaranteed from elites when relics remain, and in vaults, and build champion-specific decks. The new illustrations reuse original artwork across mechanically related items.
- Local save/resume. Starting a new expedition replaces the previous save only after confirmation.

## Controls

Select a champion. Optionally enter a world seed. Scroll the atlas vertically to explore, or use Current chamber and Regent to jump between the active floor and summit. Choose a glowing chamber and ascend the connected route. **Drag** a card onto a legal target; attacks go to foes, pure support cards go to the hero or living companions, utility cards go to the hero. All-enemy attacks still require dropping onto an enemy. Invalid drops, clicks and number keys never cast a card or spend Aether. End Turn activates companions and enemies, then draws a fresh five-card hand. The deck, contracts and journal are available in the top navigation. The relic rail is visible on the map and in battle; hover or click an icon for its effects.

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

`game.js` contains the independent deterministic game engine; `app.js` handles UI and local storage. All artwork is embedded as compact WebP assets in `art.js`, `cards-art.js`, `sprites.js`, `elite-art.js`, `act-sprites-a.js`, `act-sprites-b.js`, `campaign-art.js` and `world-art.js`. Generated audio cues are bundled in `sound-bank.js`; `sound.js` manages locally played, muteable effects. The assets and game content were created specifically for this project.

## Scope

This is an original deckbuilding game in the roguelike genre, with its own rules, story, characters, cards, maps and interface. The campaign now spans five seeded acts and 80 traversed chambers. Extensively automated path, effect, save, and UI tests cover campaign flow; human playtesting and difficulty balancing remain ongoing.
