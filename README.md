# Bomb the House

**Dig deep. Plant charges. Bring it down.**

A free, fast 2D browser game about one very determined demolition worker and a neighborhood full of houses that need to go.

### [▶ Play Bomb the House in your browser](https://mrketchup1st.github.io/bombthehouse/)

![Bomb the House gameplay — a zoomed-in tunnel, two planted charges, and the fuse lit](assets/screenshot.png)

## What is this?

You are a demolition worker with a hard hat, a hi-vis vest, and a permit. Each house has a few **weak spots** hidden in the dirt beneath it. Dig a tunnel under the house, plant a charge on every glowing target, then get out of the red blast zone before the fuse reaches zero.

The last charge lights the fuse. If you make it clear, the house comes down and you earn a clean-getaway bonus. If you are still inside the blast zone when it goes off, the house still falls — but you lose a nerve and the bonus. Run out of time and you lose a nerve without even getting the house.

No installs. No accounts. No external libraries. Just a digger with a plan.

## Features

- **A zoomed-in, 1.5× follow camera** that keeps the digger, tunnels, and blast zones large and readable.
- **A long 44-tile-wide neighborhood** — the house sits about three-quarters of the way across the map, far from the far-left entrance, so every charge means a real sideways trek. The menu frames the house; the play camera chases the worker across the open ground.
- **A HOUSE pointer** at the edge of the screen whenever the house is off-camera, plus a right-pointing arrow on the entrance sign.
- **An animated demolition worker** — hard hat, hi-vis vest, and shovel — drawn entirely at runtime.
- **Dig anywhere** through grid-based soil with instant, tactile feedback.
- **Eight house designs**, then Mark II, III… with wider layouts, more weak spots, and more rock.
- **Rock, loot, and a ticking clock** — gold adds 2 seconds and 50 points; gems add 4 seconds and 150 points.
- **Real fuse escape** — the final charge starts a 5.5-second fuse while red blast-zone tiles show exactly where not to stand.
- **Houses fall apart** into tumbling roof and wall pieces with fireballs, smoke, sparks, screen shake, and dust. At detonation the camera cuts back to the house so you never miss the collapse — even if you legged it all the way to the entrance.
- **Three nerves per house** — every attempt is a little negotiation with gravity and the clock.
- **Keyboard and touch controls**, responsive from small phones up to large desktops.
- **Synthesized sound** with Web Audio (no audio files) and a mute toggle that is remembered.
- **Local best score**, saved in the browser.

![The house coming down](assets/explosion.png)

## How to play

1. **Dig.** Use `WASD` or the arrow keys. Hold a direction to keep digging.
2. **Plant.** Stand on a glowing weak spot and press `Space` — or tap **Plant charge** on a touch screen.
3. **Run.** The last charge lights a 5.5-second fuse. Red hatched tiles mark the blast zone. Get outside every planted bomb's radius before the countdown hits zero.
4. **Repeat.** A safe escape pays a clear bonus. The next house is always a little bigger and a little more heavily rocked.

A few things worth knowing:

- **Rock cannot be dug.** Every level is checked to make sure all weak spots are still reachable, but you may need to change your route.
- **You can keep digging during the fuse**, though retracing a tunnel you already dug is faster.
- **Loot is worth a detour.** Gold is worth 50 points and 2 seconds; gems are worth 150 points and 4 seconds.
- **Timeout costs a nerve** and resets the score earned during that attempt. Surviving a house restores nerves to three for the next one.

### Scoring

| Action | Score |
| --- | --- |
| Dig a new tile | +1 |
| Plant a charge | +50 |
| Gold | +50 and +2 seconds |
| Gem | +150 and +4 seconds |
| Clean getaway | +250, plus 2 points for each second left, plus 50 for each nerve left |
| Singed getaway | No clear bonus |

## Controls

| Input | Action |
| --- | --- |
| `W A S D` / arrow keys | Dig and move |
| `Space` | Plant a charge while standing on a weak spot |
| `P` / `Esc` | Pause or resume |
| `M` | Mute / unmute sound |
| On-screen D-pad | Hold to dig (touch devices / narrow screens) |
| On-screen **Plant charge** | Plant a charge while standing on a weak spot |

The map runs 44 tiles from side to side. The camera frames roughly 16×12 tiles at a time and eases toward the worker, so you always see the nearby tunnel in detail without having to steer the view yourself. Head right from the entrance — the house is far across the neighborhood, and a **HOUSE** pointer at the screen edge keeps it in view until the camera catches up.

## Run it locally

The entire game is a static site. There is no build step and nothing to install.

```bash
git clone https://github.com/MrKetchup1st/bombthehouse.git
cd bombthehouse
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Opening `index.html` directly also works, but a local server is closer to how GitHub Pages serves it.

## How it works

- **Rendering:** One HTML5 `<canvas>` at 960×720. Soil, rocks, tunnels, houses, the demolition worker, charges, and explosions are all drawn at runtime with Canvas 2D — the game has no sprite or image assets. Static terrain is pre-rendered to an offscreen canvas and repainted only when a tile changes.
- **Camera:** The 44×18-tile world is rendered at a 1.5× zoom through a 640×480 window that follows the worker with a quick ease and stays clamped to the level bounds. The house sits 12 tiles to the right of center, leaving a long run of open ground between it and the entrance. The title screen frames the house; during play, near the surface the camera keeps the house framed when it can, and deeper down it tracks the tunnel instead of showing the whole map at once. At detonation it cuts to the house for the collapse, and it stays there behind the level-clear overlay.
- **Wide-map balance:** The generator adds more rock and a little extra loot for the 44-column world, while still checking by breadth-first search that every weak spot stays reachable.
- **Houses:** Each house is pre-rendered to its own offscreen layer. On detonation that layer is sliced into source rectangles that become physics-driven debris.
- **Level generation:** Levels are seeded with a small PRNG, so retrying a house gives you the same layout. Weak spots are spread across the footprint and stepped down in depth. Rock clusters are accepted only if a breadth-first search confirms every weak spot is still reachable from the entrance. Loot is then placed only on reachable tiles.
- **Sound:** All effects are synthesized live with Web Audio oscillators, filtered noise, and gain envelopes. Audio starts on the first user gesture to respect autoplay rules.
- **Browser-checked:** The game has been exercised end to end in headless Chromium at desktop and phone sizes, including keyboard input, touch input, fuse escapes, unsafe blasts, timeouts, game over, and level progression.

### Project layout

```text
bombthehouse/
├── index.html          # Page structure, HUD, overlays, briefing panel, controls
├── styles.css          # Theme, responsive layout, touch controls, overlays
├── game.js             # Game loop, level generation, rendering, audio, input
├── favicon.svg         # Bomb favicon
├── assets/
│   ├── screenshot.png  # README hero — fuse moment
│   ├── explosion.png   # README shot of the house coming down
│   └── og-image.png    # 1200×630 social preview card
├── .nojekyll           # Serve the site as-is on GitHub Pages
├── LICENSE             # MIT
└── README.md
```

### Browser support

Built for current versions of Chrome, Edge, Firefox, and Safari. It needs JavaScript and Canvas 2D; sound uses Web Audio when available, and the game remains fully playable if audio is unavailable or muted. Best score and sound preference use `localStorage` and fail gracefully when storage is disabled.

## License

MIT © 2026 MrKetchup1st. See [LICENSE](LICENSE).

---

If you enjoy knocking houses down, give the repo a ⭐ — and try to leave the neighborhood standing.
