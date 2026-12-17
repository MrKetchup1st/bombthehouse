# Bomb the House

**Dig deep. Plant charges. Bring it down.**

A free, fast 2D browser game about one very determined demolition worker and a neighborhood full of houses that need to go.

### [▶ Play Bomb the House in your browser](https://mrketchup1st.github.io/bombthehouse/)

![Bomb the House gameplay — a zoomed-in tunnel, one planted charge, and the fuse lit](assets/screenshot.png)

## What is this?

You are a demolition worker with a hard hat, a hi-vis vest, and a permit. Each house has a single **weak spot** hidden in the dirt beneath it. Dig a tunnel under the house, plant a charge on the glowing target, then get out of the red blast zone before the fuse reaches zero.

The charge lights the fuse. If you make it clear, the house comes down and you earn a clean-getaway bonus. If you are still inside the blast zone when it goes off, the house still falls — but you lose 10 health and the bonus. There is no level-wide timer: the only countdowns are the 5.5-second fuse after the charge is planted and, from level 2, the police timers for the first response and each backup wave.

No installs. No accounts. No external libraries. Just a digger with a plan.

## Features

- **A level picker after Play** — house 01 is open from the start; clearing a house unlocks the next one, and the unlock is saved in the browser. Choose any unlocked house; Back returns to the title.
- **An Arsenal box in the title menu** — pick **None** or the **Sub machine gun** before pressing Play. The SMG costs **100 coins to unlock** from the Arsenal using banked coins; the purchase is saved and the item is selected for you. It fires at your cursor on a 0.3-second cooldown, carries **14 rounds**, and drops an officer in 10 hits.
- **In-run SMG button and key 1** — the SMG starts unequipped on each house. When the SMG is the Arsenal item, press `1` (or click/tap the **SMG** button at the bottom-right of the game frame) to equip it; the same control unequips it. A held mouse or touch stops firing when the SMG is unequipped. Reloading only advances while the SMG is unequipped, and equipping it resets any reload progress. The button is hidden when **None** is selected.
- **A zoomed-in, 1.5× follow camera** that keeps the digger, tunnels, and blast zones large and readable.
- **A neighborhood that doubles** — levels 1–5 run 1,000 blocks wide; from level 6 onward each map runs 2,000 blocks wide. The house waits at the far right end either way. The menu frames the house; the play camera chases the worker across the whole crossing.
- **A HOUSE pointer** at the edge of the screen whenever the house is off-camera — it counts down the blocks remaining — plus a right-pointing arrow on the entrance sign.
- **Original digging pace** — digging a new block takes 0.135 seconds and retracing old tunnel takes 0.09 seconds, the same timings the game launched with.
- **No level timer** — tunnel at your own pace; the only countdowns are the 5.5-second fuse and the police response and backup timers.
- **50 health, shown as a bar** — every house starts with 50 health, tracked by the bar in the top HUD. Police bullet hits and an unsafe blast reduce it, and reaching zero ends the run.
- **Free house retries** — pausing and choosing **Restart house** is free and keeps your current health. A retry resets that house's layout and forfeits its unbanked loot.
- **Surface cameras from level 2** — they scan the top six underground rows within six blocks of their post. Cameras report instantly: entering a watched band calls the police immediately and snaps the camera alert full; the alert clears as soon as you leave. The blocks each camera watches are marked with a yellow grid. While you are inside any intact camera's watched band, both digging and walking through tunnel run at **75% speed**; digging out the block under a camera post knocks that camera down and removes its slowdown. While at least one intact camera remains, the first-response countdown runs **1.1× faster**.
- **Police response** — after the camera's call countdown, two officers arrive at the surface near you and tunnel toward you, digging through dirt and rock. They dig at one cell per 0.24 seconds and cross old tunnel at one cell per 0.12 seconds. When an officer's next dig is sideways, it can plant a demolition charge that clears 10 blocks ahead after a 0.85-second fuse (4-second cooldown); officers digging vertically never plant charges. With a clear line of sight inside nine blocks, an officer stops moving and fires 5 bullets per second. Every bullet hit costs 1 health.
- **Escalating waves** — after the first police arrival, backup waves are **45 seconds apart**. Each wave adds an officer, and from wave 2 onward a police car also pulls up. Cameras and the helicopter no longer change the wave interval.
- **Police cars** — cars park on solid surface support between you and the house. Once you are within 50 blocks of the nearest house edge, they park in a house column instead. A surviving parked car summons a new officer every 10 seconds. Parked cars can be undermined; a one-block drop is safe, but if one falls two blocks it explodes, the blast cannot hurt you, but it stuns every officer for 2 seconds.
- **Police helicopter** — arrives with the officers and hovers just to your right. At wave 1 it is unarmed and only sweeps its spotlight. While the helicopter is on scene it gives all officers a **1.2× walking and digging speed buff**. It no longer speeds up police timers. From wave 2, a long, slim steel six-barrel gatling with barrel clamps and a muzzle bracket extends from its chin bay over about 1.2 seconds. Once deployed, the gun needs **one continuous second of direct terrain line of sight** before it can fire; losing sight resets the spin-up. When revved, it fires **75 bullets per second** whenever the straight path from the helicopter to you is clear. This can include an underground player visible through an open shaft or tunnel, but undug dirt, rock, and pipes block it. Its turret rests 45° downward and swivels ±15° to track you while it has sight. Each bullet has a **15% chance to hit and cost 1 health**; the other 85% land beside you without dealing damage.
- **Ground sensors from level 4** — buried nodes sit between camera posts and now have two nested yellow ranges. The bright inner pulse lane reaches four blocks to either side and rows 10–16; standing in it slows walking and digging to 75% speed while pulses ripple out. The wider secondary halo reaches six blocks to either side and rows 9–17. Standing in that halo builds a per-sensor suspicion meter that fills in 2 seconds, drains at 10% per second when you leave, and calls the police at 100%. The sensor survives detection and breaks only when the player mines its block. Camera and sensor bands still cannot form a top-to-bottom alarm wall.
- **Water pipes from level 4** — solid 2×2 or 3×3 pipe blocks are embedded in the soil. They take two mining ticks (twice a dirt block) to burst. The burst opens the pipe footprint and pulls you in a straight line toward the nearest intact camera or ground sensor, but stops outside every camera watch band and sensor suspicion halo rather than depositing you in a detection zone. The water tears through soil blocks but stops at stone. A 3×3 pipe also douses you in dirty water, slowing walking and digging to 65% speed for your next 20 movement blocks.
- **Sub machine gun** — unlockable in the Arsenal for **100 coins**. It carries a 14-round magazine; hold left mouse or touch on the playfield to fire in the direction of your cursor. Each shot is an immediate **hitscan** beam, drawn as a bright-yellow line, and has a 0.3-second cooldown. The ray keeps going **past the cursor** until it reaches the first undug block, the map edge, or an officer; it cannot pass through blocks. Shots consume one round. The magazine cannot reload while the SMG is equipped: mining 25 blocks while it is **unequipped** refills it automatically, and equipping the gun resets any blocks-mined reload progress. The SMG starts unequipped each house — with it selected in the Arsenal, press `1` or click/tap the bottom-right **SMG** button to equip it, and use the same control again to unequip it. The aiming cursor is a cross with a drawn cross reticle (yellow when equipped, gray when unequipped), and a small in-frame badge shows rounds, reload progress, and remaining dirty-water blocks. An officer takes 10 hits to drop.
- **An animated demolition worker** — hard hat, hi-vis vest, and shovel — drawn entirely at runtime.
- **Dig anywhere** through grid-based soil with instant, tactile feedback.
- **Eight house designs**, then Mark II, III… with wider layouts and more rock.
- **Loot becomes coins** — gold is worth 1 coin and a diamond 2 coins. A successful demolition also pays an extra **5 coins**. Collected loot and the demolition bonus are only banked when the house is cleared; losing forfeits anything not yet banked. The coin count sits in the top bar and persists between runs. Dirt and loose loot no longer add score.
- **Real fuse escape** — the charge starts a 5.5-second fuse while red blast-zone tiles show exactly where not to stand.
- **Houses fall apart** into tumbling roof and wall pieces with fireballs, smoke, sparks, screen shake, and dust. At detonation the camera cuts back to the house so you never miss the collapse — even if you are already well down the tunnel.
- **Keyboard, mouse, and touch controls**, responsive from small phones up to large desktops.
- **Synthesized sound** with Web Audio (no audio files) and a mute toggle that is remembered. Muting immediately silences any plant, explosion, or other sound that is already playing.
- **Local best score and coin bank**, saved in the browser.

![The title menu's Arsenal box showing the 100-coin Sub machine gun](assets/arsenal.png)

![The house coming down](assets/explosion.png)

## How to play

1. **Pick a house.** Press **Play** at the title, then choose any unlocked house. House 01 starts open; clearing a house unlocks the next. Every pick starts a fresh run with 50 health and a clean score.
2. **Dig.** Use `WASD` or the arrow keys. Hold a direction to keep digging.
3. **Plant.** Stand on a glowing weak spot and press `Space` — or tap **Plant charge** on a touch screen.
4. **Run.** The charge lights a 5.5-second fuse. Red hatched tiles mark the blast zone. Get outside the bomb's radius before the fuse burns down; a singed blast costs 10 health and the clear bonus.
5. **Repeat.** A safe escape pays a clear bonus, and the next house restores you to 50 health. It is always a little bigger and a little more heavily rocked.

![The level picker after pressing Play](assets/level-select.png)

The title menu's **Arsenal** box is shown before Play. Choose **None** (no sidearm) or the **Sub machine gun**. The SMG costs **100 coins to unlock**; click its locked Arsenal card to buy it with banked coins. The purchase is saved, the SMG stays available on later runs, and it is selected automatically. With the SMG selected, the in-run **SMG** button and `1` control appear. The magazine holds **14 rounds**, the SMG starts unequipped each house, and shots are 0.3 seconds apart; each shot is an instant bright-yellow hitscan beam that continues past the cursor until it hits a solid block, the map edge, or an officer. It cannot shoot through blocks, and each officer takes 10 hits to drop. Press **1** or click/tap the **SMG** button to equip it, and press **1** or the button again to unequip it. While equipped, hold left mouse or touch on the playfield to fire at your cursor. **Reloading only works while the SMG is unequipped**: after you have fired, mining **25 blocks** while it is stowed reloads the magazine automatically, and equipping it resets any reload progress. When you equip the SMG, the badge and Foreman's notes say that reloading is disabled; when you unequip it, they show the current blocks-mined progress again.

A few things worth knowing:

- **Rock cannot be dug.** Every level is checked to make sure the weak spot is still reachable, but you may need to change your route.
- **Water pipes and ground sensors appear from level 4.** Ground sensors show a brighter inner pulse lane that slows you and a wider suspicion halo that fills a meter over 2 seconds and calls the police at 100%. They break only when you mine their block. Water pipes are two-tick hazards whose burst carries you toward the nearest camera or sensor but stops outside all surveillance ranges.
- **You can keep digging during the fuse**, though retracing a tunnel you already dug is faster.
- **Loot pays coins.** Gold is worth 1 coin and a diamond 2 coins. Clearing the house also pays a separate **5-coin demolition bonus**. The coins are banked when the house is cleared; if health reaches zero before that, the unbanked loot and demolition bonus grant nothing. Banked coins persist across runs and reloads.
- **A singed getaway** costs 10 health and the clear bonus, but the house still comes down. Surviving a house restores you to 50 health for the next one.
- **Retries are free.** Restarting a house from pause costs no health and keeps your current health; it resets the house layout and forfeits its unbanked loot.
- **Bailing out.** Press **M** (or choose **Main menu** from the pause overlay) to return to the title. This abandons the current house and forfeits unbanked loot; banked coins and the best score stay.

### Cameras and police

Starting on level 2, cameras are bolted to the surface every 100 blocks. They scan the top six underground rows, six blocks either side of the camera.

- There is no detection delay: a camera calls the police the instant it sees you and its alert bar is full only while you are in view. Leaving clears the alert immediately; there is no 10-second drain.
- While any intact camera is watching you, both digging and tunnel walking slow to **75% speed**. Leaving the yellow band or destroying that camera removes its slowdown.
- Blocks inside a camera's watched band are marked with yellow grid outlines, so you can see which tunnels are exposed.
- To destroy a camera, dig out the block directly under its post and stand on it at the surface row. The camera collapses, its bar vanishes, and its yellow watch band clears.
- The instant a camera sees you, it calls the police. A blue chip shows the first response countdown, then the current officer count and a countdown to the next wave.
- While at least one intact camera remains, the first-response countdown runs 1.1× faster. Backup waves are a flat 45 seconds apart; cameras and the helicopter do not shorten that timer.
- When the response countdown runs out, two officers arrive at the surface near your current position and dig toward you through soil and rock. They dig at one cell per 0.24 seconds. When an officer's next dig is sideways, it can plant a demolition charge that clears 10 blocks ahead after a 0.85-second fuse; charges have a 4-second cooldown and are never used while the officer is digging vertically. When an officer has a clear straight line within nine blocks, it stops moving and fires 5 bullets per second. Each following wave adds another officer.
- Every bullet hit costs 1 health. If your health reaches zero, the run ends.
- Starting with wave 2, a police car also drives in with each wave. It targets a surface column between you and the house; once you are within 50 blocks of the nearest house edge, it targets a column on the house instead. Cars only target surface cells with intact support, so they no longer drop into a pre-existing hole as they arrive. Once parked, each surviving car summons a new officer every 10 seconds. A parked car rests on the surface tile beneath its center. If that tile and the one under it are dug out and the car falls two blocks, it explodes; a one-block drop does not. The blast cannot hurt you, but it stuns every officer for 2 seconds.
- A police helicopter arrives with the officers. It hovers just to your right. At wave 1 it carries no gun and only sweeps its spotlight; its presence still gives all officers a 1.2× walking and digging speed buff. It does not speed up police timers. From wave 2 onward its long, slim steel six-barrel gatling slides out of the chin bay over about 1.2 seconds. Once it is deployed, a clear direct line of sight starts a 1-second spin-up; it holds fire during that second, and losing sight clears the spin-up and stops firing. When revved, it fires **75 bullets per second** whenever the straight path from the helicopter to you is clear — including down an open shaft to an underground player — while undug terrain blocks it. Each bullet has a **15% chance to hit and cost 1 health**; the other 85% land beside you without dealing damage. The gun rests 45° downward and swivels ±15° to aim while it has sight.
- Finishing the house still clears the level; cameras and the police response reset for the next house.

![Yellow camera-range blocks, an arriving officer, and the helicopter's minigun](assets/police.png)

![A police car on the surface while the helicopter follows](assets/police-car.png)

### Water pipes and ground sensors

Starting on level 4, every house adds a water-pipe network and buried ground sensors.

**Ground sensors**

- The buried sensor nodes sit at alternating columns between the surface cameras. Each sensor has a **secondary suspicion halo** reaching six blocks to either side over rows 9–17 and a **primary pulse lane** two blocks smaller in both directions, reaching four blocks to either side over rows 10–16. Both are drawn as yellow grids; the inner lane is brighter.
- Sensor pulses slow walking and digging to **75% speed** while you are inside the primary lane. The pulses are drawn as expanding yellow rings clipped to that lane.
- Standing inside the wider halo builds that sensor's suspicion meter. It fills in **2 seconds** (50% per second), drains at **10% per second** while you are outside the halo, and calls the police when it reaches 100%. The inner lane is also inside the halo, so close exposure builds suspicion as well as slowing you. The meter is drawn above the sensor.
- Detection does not destroy a sensor. It survives until the player mines its block. Camera watch bands and sensor halos still cannot combine into a full-height alarm wall.

**Water pipes**

- Every level from 4 onward has at least two solid pipes; they alternate between **2×2 and 3×3** and increase on the 2,000-block maps. Intact pipe cells work like rock: they block walking and officers until the player breaks them.
- A pipe takes **two mining ticks** to break — twice a dirt block. The first tick cracks the housing and shows `PIPE 1/2`; the second bursts the whole pipe and opens its full footprint.
- The burst pulls you in a straight line toward the closest intact camera or ground sensor, but stops at the last safe cell before any intact camera watch band or sensor suspicion halo. It also never finishes on a device cell. The rushing water **breaks soil blocks along the way but cannot break stone**. Target weak spots and other intact pipes also stop the flush. If stone or a surveillance range is in the way, the player ends at the last clear block before it.
- A **3×3** pipe also releases dirty water. Walking and digging slow to **65% speed for the next 20 blocks you move through**; a 2×2 pipe does not trigger the effect. A small badge at the bottom-left of the game frame counts down dirty-water blocks and shows SMG ammunition/reload progress.
- Water pipes are validated during generation so they cannot cut off the house's weak spot, and police officers cannot tunnel through an intact pipe. Only the player's digging bursts them.

### Scoring and coins

| Action | Score | Coins |
| --- | --- | --- |
| Dig a new tile | — | — |
| Plant a charge | +50 | — |
| Gold | — | +1, banked on a successful clear |
| Diamond | — | +2, banked on a successful clear |
| Demolition bonus | — | +5, banked on a successful clear |
| Clean getaway | +250, plus 3 for each health point left | Collected loot and demolition bonus are banked |
| Singed getaway | No clear bonus | Collected loot and demolition bonus are banked if you survive |

Dirt and loose loot no longer add score. Loot coins are banked when the house comes down, including on a singed clear if you still have health, and every successful clear adds the separate 5-coin demolition bonus. If health reaches zero, the unbanked loot and demolition bonus grant nothing; coins already banked and the best score remain saved. The coin count is in the HUD's top bar.

## Controls

| Input | Action |
| --- | --- |
| `W A S D` / arrow keys | Dig and move |
| `1` | With the SMG selected in the Arsenal: equip it; press again to unequip it |
| Bottom-right **SMG** button | With the SMG selected: click/tap to equip or unequip it |
| Left mouse / touch on the playfield | With the SMG equipped: hold to fire yellow hitscan beams at the cursor |
| `Space` | Plant a charge while standing on a weak spot |
| `P` / `Esc` | Pause or resume |
| `M` | Return to the main menu |
| Top-bar **Sound** button | Mute / unmute sound |
| On-screen D-pad | Hold to dig (touch devices / narrow screens) |
| On-screen **Plant charge** | Plant a charge while standing on a weak spot |

The first five maps run 1,000 blocks from side to side; from level 6 onward, each map runs 2,000 blocks wide. The camera frames roughly 16×12 blocks at a time and eases toward the worker, so you always see the nearby tunnel in detail without having to steer the view yourself. Head right from the entrance — the house is at the far end of the neighborhood, and a **HOUSE** pointer at the screen edge counts down the remaining blocks until the camera catches up.

## Run it locally

The entire game is a static site. There is no build step and nothing to install.

```bash
git clone https://github.com/MrKetchup1st/bombthehouse.git
cd bombthehouse
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Opening `index.html` directly also works, but a local server is closer to how GitHub Pages serves it.

## How it works

- **Rendering:** One HTML5 `<canvas>` at 960×720. Soil, rocks, tunnels, houses, the demolition worker, charges, and explosions are all drawn at runtime with Canvas 2D — the game has no sprite or image assets. Terrain is rendered lazily into small 8×8-block offscreen chunks around the viewport and rebuilt only when a tile in that chunk changes, so a 1,000- or 2,000-block world never needs a 40,000- or 80,000-pixel canvas.
- **Camera:** The 1,000×18- or 2,000×18-tile world is rendered at a 1.5× zoom through a 640×480 window that follows the worker with a quick ease and stays clamped to the level bounds. The house sits at the far right end, with six blocks of open ground beyond it. The title screen frames the house; during play the camera chases the worker. At detonation it cuts to the house for the collapse, and it stays there behind the level-clear overlay.
- **Sky and scenery:** Stars, clouds, hills, and trees are generated for the visible span, so the same handful of drawing calls work at the entrance, at the house, or anywhere in between.
- **Level picker:** Pressing **Play** opens a twelve-button house picker (levels 1–12). House 01 is open by default; clearing house N unlocks house N+1, and locked buttons are disabled until then. The highest unlocked house is saved in `localStorage`, so progression survives reloads. Choosing an unlocked level starts with 50 health, a clean score, and no carried-over cameras or police state; a run that starts at level 5 advances to level 6 as normal, and clearing house 12 continues into house 13 automatically. Levels 1–5 use 1,000-block maps; levels 6–12 use 2,000-block maps. **Back** restores the title overlay. Hovering or focusing a button previews the house name.
- **Long-haul pacing:** Digging takes 0.135 seconds and walking through old tunnel 0.09 seconds per block — the original launch pace, about 7.4 new blocks a second. There is no level-wide time limit.
- **Surveillance:** Level 2+ levels place cameras on the surface every 100 blocks. Each camera scans rows 3–8 (the top six underground rows) within six blocks to either side, and every tile in those watched bands is tinted yellow. Its alert is full and calls the police the instant it sees the player; the alert clears immediately when the player leaves. The call starts a 60-second police timer. While the player is inside at least one intact camera's watched band, their movement and digging speed is multiplied by 0.75 (both new-soil digging and old-tunnel walking). Destroying a camera removes its portion of the watched area and its slowdown. Standing at row 3 in a camera's column destroys it: its bar and watched band disappear, and a broken post remains. While at least one intact camera remains in the level, the first-response countdown is multiplied by 1.1 (runs 10% faster).
- **Ground sensors and water pipes:** From level 4, buried sensors sit at alternating columns between cameras. Each has an outer suspicion halo (six blocks to either side, rows 9–17) and a smaller inner pulse lane (four blocks to either side, rows 10–16, two blocks smaller in both directions). Standing in the inner lane applies the pulse slowdown, multiplying movement and digging by 0.75, and draws bright expanding pulse rings. Standing in the outer halo fills that sensor's suspicion meter at 50% per second (2 seconds to full); outside the halo it drains at 10% per second. At 100% it calls the police. The inner lane is inside the halo, so it builds suspicion while also slowing the player. Sensors remain intact and keep their grids; only mining a sensor's block breaks it. Camera and sensor vertical bands remain separate, so they cannot form a top-to-bottom alarm wall. Level 4+ also places solid 2×2 and 3×3 water pipes before loot. Each pipe has two mining ticks' worth of health; the tick that empties it opens the whole footprint and starts a straight flush toward the nearest intact camera or sensor. Every non-stone cell before stone, a target weak spot, another intact pipe, a device cell, or any intact camera watch band / sensor suspicion halo is broken off. The player stops at the last safe cell before that obstacle. A 3×3 burst applies dirty water for the next 20 movement blocks, multiplying move/dig speed by 0.65 until the counter reaches zero. The pipe footprint counts as mined blocks for the SMG's reload while the SMG is unequipped; blocks broken by the flush itself do not. The in-frame badge shows both dirty-water blocks remaining and SMG rounds/reload progress.
- **Police waves:** When the first timer expires, two officers spawn on the surface near the player and tunnel one cell at a time toward the player's current row and column. Backup waves are a flat 45 seconds apart; cameras and the helicopter do not shorten that timer. Each wave adds one officer, and from wave 2 onward one police car also pulls up. The chip shows the current officer count and the countdown to the next wave. Officers dig at one cell per 0.24 seconds and cross old tunnel at one cell per 0.12 seconds; while the helicopter is present those walk and dig timers advance 1.2× faster. When an officer's chosen next dig is sideways and its charge is off cooldown, it plants a charge (0.85-second fuse) that clears up to 10 cells in that horizontal direction; charges have a 4-second cooldown and are not planted while the officer is digging vertically. With a clear line of sight within nine blocks, an officer stops moving and fires at 5 bullets per second. Every bullet hit removes 1 health.
- **Police cars and stuns:** Cars drive in from off-screen and target a surface column between the player and the house. If the player is within 50 blocks of the nearest house edge, the target switches to a house column; repeated cars take separate house columns. Cars only target surface cells whose support is intact, so a pre-existing hole cannot drop a newly arriving car. Once parked, a surviving car summons a new officer every 10 seconds; summons appear at a free surface column near the car. A car checks the support tile beneath its center; when that tile is dug out it falls. A one-block drop is safe; a fall of two tiles detonates the car. The explosion never damages the player; it sets a two-second stun that freezes all officers' movement and fire, then they resume. Each car stands on a single support column, and rows 3–4 are always diggable.
- **Helicopter:** The helicopter targets a point 96 pixels to the right of the player's column and follows at rate 6. On wave 1 its chin bay is closed: it does not attack, still shines its searchlight on the surface, and gives all officers a 1.2× walking/digging speed buff. From wave 2 it slides out a long, slim steel six-barrel gatling over 1.2 seconds; the gun has thin rotating barrels, two barrel clamps, a rotating muzzle cluster, and a slimmed rotor housing styled after the reference minigun. It only starts firing once fully extended. After that, whenever the gun is deployed and the helicopter has direct terrain line of sight to the player, the spin rate ramps from 8 to 34 rad/s over 1 second; the gun cannot fire during that spin-up. Losing sight clears the spin-up, so each new exposure needs a fresh second before the first shot. The line of sight is a straight ray from the helicopter to the player: open sky and dug tunnel cells pass, while undug dirt, rock, and intact pipes block it. This lets the helicopter fire down an open shaft at an underground player but not through solid terrain. The gun rests at 45° below horizontal and, while it has sight, clamps its aim toward the player to 30°–60° (45° ± 15°). While revved it fires **75 bullets per second**; every bullet gets an independent **15% hit roll**. A hit removes 1 health, while a miss is drawn as a tracer landing to either side of the player and deals no damage.
- **Health and retries:** The player has 50 maximum health, reset at the start of each house. Police bullets cost 1 health each and an unsafe player blast costs 10. Pausing and choosing **Restart house** is free: it resets that house and its unbanked loot but keeps current health. Health reaching zero ends the run.
- **Coins:** Gold adds 1 to a pending coin total and a diamond adds 2. A successful clear also adds a separate 5-coin demolition bonus. Pending loot coins are banked only when the house is cleared, including a singed clear with health remaining; a game over discards unbanked loot and the bonus. The total is persisted in `localStorage` and shown as the Coins stat in the HUD.
- **Wide-map balance:** The rock budget scales with the current map width, and the finished rock layout is checked with a breadth-first search once per layout attempt so the weak spot stays reachable.
- **Arsenal and SMG:** The title overlay renders an Arsenal from a short item list: **None** (0 coins, no sidearm) and **Sub machine gun** (**100 coins to unlock**). Clicking the locked SMG card buys it when the player has at least 100 banked coins: 100 coins are deducted, the unlock is saved in `localStorage`, the card changes to **Unlocked**, and the SMG is auto-selected. If the player has fewer than 100 coins, a message reports how many more are needed and nothing is deducted. Clearing house 04 no longer grants the SMG. Selecting **None** leaves the run without an SMG: the in-run button is hidden and `1` does not equip one. The SMG starts unequipped each house. With it selected, pressing `1` or clicking/tapping the in-run **SMG** button equips it; the same control unequips it and releases any held fire input. The pointer becomes a crosshair with a nearby cross reticle (yellow when equipped, gray when unequipped). Firing is hitscan: the cursor only sets the direction. A ray is traced from the worker, past the cursor, through dug tunnel cells until it reaches the first undug terrain block (dirt, stone, or an intact pipe), the map edge, or an officer; officers beyond a block cannot be hit. The nearest officer on the clear part of the ray takes damage on the same frame, and a bright-yellow beam is drawn to the officer or the blocking point. Each shot consumes one of 14 rounds, and an empty magazine cannot fire. Reload progress advances only while the SMG is **unequipped** and the magazine is below full: each newly mined block counts, and at 25 blocks the magazine refills to 14. Equipping resets the counter to 0, and mining while equipped neither counts nor reloads the gun. The pipe footprint counts as mined blocks while unequipped; blocks broken by a pipe flush do not. The shot subtracts 1 of the officer's 10 health; at 0 health the officer is removed. The bottom-left badge shows the equipped state, rounds, reload progress (only while unequipped), and dirty-water blocks remaining.
- **Map widths:** Level 6 onward doubles the column count to 2,000, widens the rock budget, and generates more surface cameras, ground sensors, and water pipes. The camera, house pointer, police spawns, and terrain borders all read the current level's width.
- **Houses:** Each house is pre-rendered to its own small offscreen layer covering just the house. On detonation that layer is sliced into source rectangles that become physics-driven debris.
- **Level generation:** Levels are seeded with a small PRNG, so retrying a house gives you the same layout. The single weak spot sits centered under the house. The rock layout is validated with a breadth-first search so the weak spot is still reachable from the entrance. From level 4, water-pipe footprints are placed on dirt and reachability is revalidated with pipes treated as solid; loot is then placed only on reachable dirt. Buried ground sensors are placed in the lower half on dirt tiles without loot, at alternating columns between the cameras.
- **Sound:** All effects are synthesized live with Web Audio oscillators, filtered noise, and gain envelopes. Audio starts on the first user gesture to respect autoplay rules.
- **Browser-checked:** The game has been exercised end to end in headless Chromium at desktop and phone sizes, including keyboard input, touch input, the title-menu Arsenal box, the M-key and pause-menu returns to the main menu, the level picker with only house 01 enabled on a fresh profile, houses 02–12 disabled, sequential house clears unlocking the next house and persisting across reloads, 1,000-to-2,000-block map transitions, police cars targeting between the player and house or at the house within 50 blocks, police cars spawning on intact support and surviving a one-block drop while detonating on a two-block fall, car officer summons on a 10-second timer, a 50-health bar with no heart display, free house restarts that keep current health, unsafe-blast health loss, dirt giving no score, delayed coin banking on wins, no coin bank on a loss, coin persistence, a 2-coin diamond value, a 5-coin demolition bonus on safe and singed clears, no demolition bonus on a game over, officer charges that clear exactly ten horizontal blocks, no officer charges while digging downward, measured 5-bullet/second officer fire while standing still, measured 75-bullet/second helicopter fire with an independent 15% per-bullet hit chance, misses landing beside the player with no damage, a wave-1 unarmed helicopter with no gun and no shots, the 1.2× officer speed buff, a 1.2-second wave-2 gun deployment that holds fire until ready, the 1-second gatling spin-up after direct line of sight opens (held through the ramp and reset when sight is blocked), helicopter line-of-sight firing through an open underground tunnel, two-block-shrunken sensor pulse lanes, sensor pulse slowdown, 2-second suspicion fill and 10%-per-second drain with police called at 100%, pipe flushes stopping outside all camera watch bands and sensor suspicion halos, a 45-second backup-wave interval that the helicopter and cameras no longer speed up, measured 1.1× camera speed on the initial response countdown, the two-card Arsenal with the SMG locked at 100 coins on a fresh profile, insufficient-coins feedback, a 100-coin purchase that deducts and saves coins, changes the card to Unlocked, auto-selects the SMG and persists, and clearing house 04 no longer unlocking the SMG, the in-run SMG button and `1` toggle only when the SMG is selected, unequipped/equipped states, blocked firing while unequipped, held-fire cancellation on unequip, crosshair cursor and drawn reticle, immediate bright-yellow hitscan shots (officer health dropped on the same dispatched pointerdown), shots that extend past the cursor to hit an officer, blocked shots on an officer behind an undug block, a 0.3-second cooldown, 10-hit officer downs, hold-to-fire, a 14-round magazine that blocks firing while empty, reload progress that only advances while the SMG is unequipped, no progress or reload while equipped, a reload counter reset on equipping, a refill after 25 blocks mined while unequipped, partial-reload progress, level-4 water pipes and ground sensors (both pipe sizes, two-tick pipe mining, stone-safe flush paths, a 2×2 pipe with no dirty-water effect versus a 3×3 pipe whose 20-block debuff drains over 20 movement blocks, the two-tone yellow sensor grids, sensor pulse slowdown in the inner lane, 2-second suspicion buildup and 10%-per-second drain, sensor destruction only after mining the sensor block, non-overlapping camera/sensor coverage bands), the desktop and phone title layout, per-bullet health damage, fuse escapes, timer-free play, yellow camera-range marking, six-block horizontal camera and outer sensor ranges with the camera band rows 3–8, the sensor suspicion halo rows 9–17, and the inner pulse lane radius 4 over rows 10–16, camera destruction, measured camera-slowdown digging and walking, immediate audio muting of active sources and muted planting/explosions, increasing police waves, police-car arrivals, falls, explosions and stuns, aiming turret tracking, instant camera reporting that calls the police with no fill delay, camera alerts that clear immediately on leaving, camera call timers, police line-of-sight fire, game over, and 12-level progression.

### Project layout

```text
bombthehouse/
├── index.html          # Page structure, HUD, overlays, briefing panel, controls
├── styles.css          # Theme, responsive layout, touch controls, overlays
├── game.js             # Game loop, level generation, rendering, audio, input
├── favicon.svg         # Bomb favicon
├── assets/
│   ├── screenshot.png   # README hero — fuse moment
│   ├── arsenal.png      # README shot of the title-menu Arsenal box
│   ├── explosion.png    # README shot of the house coming down
│   ├── level-select.png # README shot of the Play level picker
│   ├── police.png       # README shot of the cameras and police response
│   ├── police-car.png   # README shot of a police car on the surface
│   └── og-image.png     # 1200×630 social preview card
├── .nojekyll           # Serve the site as-is on GitHub Pages
├── LICENSE             # MIT
└── README.md
```

### Browser support

Built for current versions of Chrome, Edge, Firefox, and Safari. It needs JavaScript and Canvas 2D; sound uses Web Audio when available, and the game remains fully playable if audio is unavailable or muted. Best score, coin balance, and sound preference use `localStorage` and fail gracefully when storage is disabled.

## License

MIT © 2026 MrKetchup1st. See [LICENSE](LICENSE).

---

If you enjoy knocking houses down, give the repo a ⭐ — and try to leave the neighborhood standing.
