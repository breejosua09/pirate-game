# Blacktide Ledger — Six-Wave Wind-Sailing Cannon Duel

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/breejosua09/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/breejosua09/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

An original pirate game that plays offline in a desktop browser from its
own static files. Captain the brig **The Salt Ledger** across a charted
sea: read the live wind, mind your cargo, shift crew between sails, guns
and repairs, and sink every sail that answers your flag — six waves of
sloops and brigs stand between you and the richest ledger on the
Spanish Main.

## What makes it a game, not a demo

- **Live wind that changes how you sail** — direction and strength drift
  and gust; running before the wind is fast, beating into it is a crawl,
  and the wind compass on the HUD shows where it blows.
- **Cargo and crew trade against speed and guns** — every chest and crate
  you haul slows the ship; every hand you move to the guns reloads faster
  but leaves the sails short and the hull unpatched.
- **A sea worth exploring in more than one direction** — three charted
  islands, rocks, drifting pickups and enemies arriving from every
  horizon edge.
- **Cannon fire with weight** — aim with the mouse, a dotted arc drawn
  on the water shows the predicted strike, and balls drift with the wind
  before they splash or strike.
- **Complete** — title screen, six waves, score and gold, three ships
  (lives), a game-over ledger with your final score and best, and a
  restart. Synthesized WebAudio effects, no audio files, no network.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080).

- **A / D or ← / →** helm (port / starboard)
- **W / S or ↑ / ↓** raise / lower sail
- **Mouse** aim the cannons — **Click or Space** fire
- **1 / 2 / 3** shift one crew hand to sails / guns / repairs
- **P** pause · **M** sound on/off · **Enter** start / sail again

Sink sloops (+150) and brigs (+300), gather chests (+50) and crates
(+30), clear a wave for a bonus of 100 gold per wave. Carpenters patch
your hull once the guns have been quiet for five seconds.

## Layout

- `game/` — the playable game (static files only, no network requests)
  - `game/index.html`, `game/src/config.js` (tuning),
    `game/src/random.js` (seeded RNG), `game/src/input.js` (keyboard +
    mouse), `game/src/wind.js` (live wind + point of sail),
    `game/src/world.js` (ships, waves, cannonballs, cargo, crew),
    `game/src/render.js` (charted sea, ships, HUD, panels),
    `game/src/audio.js` (synthesized effects),
    `game/src/shots.js` (screenshot scenes), `game/src/main.js`
- `screenshots/` — 4 screenshots, real renders of the game's own code
- `shots.json` — the scenes behind the screenshots
- `test-pirate.mjs` — headless logic tests (`node test-pirate.mjs`)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's copy, unchanged
- `serve.ts` — a tiny static server for local play-testing

## Screenshots

`?shot=title|sail|battle|over&seed=N` stages a scene from a real
simulated game (the autopilot sails and fires under the real rules from
a fixed seed), so the same seed always gives the same frame. Take them
with `node shots-take.mjs` (no server needed; pass
`--base=http://localhost:8080` to shoot through a running `serve.ts`
instead).

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dt03mapj&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
