# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Lullock rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/haidildariell/lullock-v1/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Lullock reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/haidildariell/lullock-v1/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95

Mothlight: a slow ring of fireflies under a night sky. Drag the ring — or
use the arrow keys — to settle three constellations (a moth, a lantern, a
cradle) into their faint outlines. Each settled shape dims the sky one
level and quiets the hum a little more. After the third, a short breathing
cue closes the session: breathe in for four, out for six, three slow
cycles, then goodnight.

No score, no timer, no fail state, no fast action. The whole point is
winding down.

## How to open it

Serve `game/` with any static server, then open `index.html`:

```sh
node serve.ts
# open http://localhost:8080/
```

Or: `python3 -m http.server 8080 --directory game` and open
http://localhost:8080/.

## How it is built

Plain static files, no build step, no network, no external libraries. The
sound is WebAudio synthesis only (it starts on your first click or key
press). The source is split by job:

- `game/src/config.js` — palette, constellations, dim levels, breath timing
- `game/src/world.js` — sky state, ring turning, settling, dimming, breath clock
- `game/src/render.js` — everything painted on the canvas
- `game/src/input.js` — drag and arrow keys
- `game/src/audio.js` — the soft hum and the settling chime
- `game/src/shots.js` — deterministic `?shot=start|play|end&seed=1` staging
- `game/src/main.js` — the frame loop that wires it together

Screenshots are staged with `?shot=start|play|end&seed=1` (see `shots.json`).
