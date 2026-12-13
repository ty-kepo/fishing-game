# Lantern Tide — Night-Market Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ty-kepo/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ty-kepo/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Dusk on the pier, lanterns lit, and the night market opens in three
minutes. You are the fisher who has to fill its order: **earn 320 coins**
before the clock runs out. Cast into a living harbour, sink the lure to
where the big fish cruise, strike the instant the bite flashes, then
win the reel fight without snapping the line. Every catch is weighed,
priced and written into the **catch log**; coins buy better tackle in
the **shop** between casts.

## How to play

- **Mouse** aims the cast; **hold SPACE / mouse / touch** to charge
  power (the dashed arc previews the landing spot), **release** to throw.
- **W/S or ↑/↓** sink or raise the lure. Sardines and mackerel cruise
  shallow; snapper, grouper, Moonfin Tuna and the legendary Golden
  Lantern Koi hold deeper water and pay far more per kilo.
- Fish investigate a glowing lure — when the **“!”** flashes you have
  under a second to press and hook it, or it spits the hook and flees.
- **The fight:** hold to reel the fish in, but tension climbs while you
  hold and surges when the fish darts. Ease off before tension hits the
  red or the line snaps and the fish is gone.
- **B** opens the tackle shop (clock paused): **1** Glow Bait (fish
  notice sooner), **2** Braided Line (tension rises slower),
  **3** Bright Lantern (rare fish visit more). Clicking a shop row buys too.
- **R** reels in an empty lure / restarts · **P** pause · **M** mute ·
  **A/D** nudge the aim. Touch: tap-hold to charge and reel.
- Win by reaching 320 coins in 3:00; the closing grade (D–S) rewards
  overshooting the order. Lose and the stall closes short — either way
  the log shows exactly what the evening was worth.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server:

```
node serve.ts        # then open http://localhost:8080
```

Hand-in program (copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — shell, hint line and screen-reader status.
- `game/src/config.js` — species table, upgrades, palette, grading.
- `game/src/game.js` — simulation: casting, bites, reel fight, market.
- `game/src/render.js` — dusk harbour painting, fish, HUD, log & shop.
- `game/src/audio.js` — WebAudio synth (splashes, bites, market bells).
- `game/src/main.js` — keyboard/mouse/touch input, screenshot poses.
- `vendor/makefun-game.ts` — make.fun kit library, copied unchanged.

Original art, names and sounds, drawn and synthesised in code. MIT licensed.
