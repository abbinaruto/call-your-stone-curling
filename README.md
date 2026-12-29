# call-your-stone-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/abbinaruto/call-your-stone-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/abbinaruto/call-your-stone-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Call Your Stone — Lantern Rink Curling.** A complete curling game on a
lantern-lit night rink, played from above with keyboard and mouse, offline
from static files. Its twist: before every delivery you must **call the
shot** — DRAW, GUARD, TAKEOUT or FREEZE — and making your call earns a
style star that breaks tied matches. The whole sheet is always on screen:
hack, hog lines, free-guard zone, tee and back lines, the house, stones of
both teams, the polished brush trail behind a swept stone, and end, hammer
and score in the scoreboard.

![Cover: a called draw being swept home](screenshots/1-cover-called-draw-sweep.jpg)
![Aiming a called takeout with predicted curl arc](screenshots/2-aim-takeout-curl-arc.jpg)
![End scored, counting stones ringed](screenshots/3-end-scored-counting-stones.jpg)
![Lantern Cup final hammer stone, called freeze](screenshots/4-cup-final-hammer-freeze.jpg)

## The game

- **Real curling structure** — 8 stones per side per end, alternating
  deliveries, hammer to the team that did not score (blank end keeps it),
  free-guard zone protected until the fifth stone, hog-line removal,
  house scoring stone by stone, extra end if tied.
- **Believable stones** — ice friction, rotation curl that bends late as
  the stone slows, granite collisions with spin transfer, guards,
  takeouts, freezes and draws that are all worth playing.
- **Sweeping that matters** — hold SPACE or the mouse while your stone
  slides: the brushes polish a visible lane, the stone carries farther
  and its curl straightens. Weight set matches the shot played.
- **Called shots** — the dashed preview arc shows your predicted curl;
  call draw/guard/takeout/freeze (keys 1–4) and earn ★ style for making it.
- **Three AI skips** who read the house, plan guards/draws/takeouts/
  freezes and search lines and weights by simulating deliveries:
  Maren Voss (club), Tomas Reber (regional), Ingrid Halvorsen (champion).
- **Modes** — Quick Match (4 ends), Full Match (8 ends), and the Lantern
  Cup knockout through all three skips. Synthesised rink sound, no assets,
  no network requests. `?demo=1` replays a seeded staged end.

## Controls

- **Mouse** aim · **wheel / ↑ ↓** weight · **A / D** in-turn / out-turn
- **1–4** call draw / guard / takeout / freeze · **ENTER** deliver
- **SPACE or hold mouse** sweep while the stone slides · **M** mute · **ESC** menu

## Run it

```sh
node serve.ts
# then open the printed address in a desktop browser
```

Hand-in check (writes `game/`, `screenshots/` and `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
