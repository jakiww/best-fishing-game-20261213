# Glasslake Dusk

![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jakiww/best-fishing-game-20261213/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jakiww/best-fishing-game-20261213/reward.svg)

A complete fishing game that plays offline in a desktop browser from its own
static files — entry for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

One mountain lake, one day from dawn to nightfall, ten kinds of fish. The
sky and water change colour by the hour, and so does what bites: bass hunt
the reed shallows at dawn and dusk, catfish and moon eels wake after dark,
and something old and glassy cruises the deep middle if your cast can
reach it.

## How to play

- **Pick a spot** — `1` Old Dock, `2` Reed Shallows, `3` Deep Middle.
  Depth and distance decide which species can reach your bait.
- **Cast** — hold `SPACE` or the mouse to charge, release to throw.
  The white marker on the power meter is where the spot's good water starts;
  a short cast fishes shallower than the spot promises.
- **Strike** — nibbles are teases. When the bobber dives, the fish's
  silhouette rises under it and **STRIKE!** fills the frame: press fast.
  Strike early and you spook it; strike late twice and it drifts off.
- **Weather** — rain showers and mist roll over the lake in spells.
  Rain wakes everything up (faster bites, bolder rare fish); mist slows
  the panfish but coaxes the old, rare things up from the deep. The
  HUD names the weather while it lasts.
- **Fight** — hold to reel while the fish rests, **let go when it runs or
  dives**. Tension climbs while you hold against a fighting fish; sit in
  the red past your line's limit and it snaps. Mashing loses fish —
  reading them lands them.
- **Log & shop** — every catch is counted in the HUD and written into the
  catch log (`L`): species, weight, value, hour. Sell the bucket at the
  lakeside shop (`B`) and buy gear that changes the game: rods cast
  farther, line forgives more tension, bait bites sooner and tempts
  rarer fish.
- Fish until 22:00, read the day's summary, and start the next dawn with
  your gear and coins. `P` pauses, `M` mutes the synthesized lake sounds.

## Controls

| Input | Does |
| --- | --- |
| Hold `SPACE` / mouse | Charge the cast; release to throw |
| Tap `SPACE` / click | Strike when the bobber dives |
| Hold / release during a fight | Reel / give line |
| `1` `2` `3` | Old Dock · Reed Shallows · Deep Middle |
| `L` / `B` | Catch log / lakeside shop (`Esc` closes) |
| `P` / `M` | Pause / mute |

Every button is also clickable. The bite, the catch, and the one that
got away are announced to screen readers via an aria-live status line.

## Reading the fight

Each species fights in one of three ways, and the fight meter names it:
**steady** fish (bluegill, perch, koi) pull evenly — reel through and
watch the red; **runners** (trout, bass, pike) bolt without warning —
let go the instant they run; **divers** (catfish, moon eel, the Glass
Sturgeon) plunge and spike the tension — ease off or they snap you on
the way down. You can hear it too: the reel clicks climb in pitch as
tension builds, and the rod creaks before the line goes. Stronger,
rarer fish also give you a shorter strike window, and a cast that
overshoots a spot's reach fishes slightly deeper water — which is how
a full-power cast at the Deep Middle finds the sturgeon.

## What's in the lake

Bluegill, Pumpkinseed, Golden Perch, Rainbow Trout, Largemouth Bass,
Northern Pike, Channel Catfish, Ember Koi, Moon Eel, and the legendary
Glass Sturgeon — each drawn as its own species, each with its own hours,
depths, weight range, and way of fighting on the line (steady pulls,
sudden runs, deep dives). Rare catches ring a longer jingle.

## Running it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

No network requests, no libraries — canvas 2D and WebAudio synthesis only.
`main.ts` (Node 22) is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` via the
vendored library in `vendor/makefun-game.ts`.

## Source layout

- `game/src/config.js` — spots, species, gear, and hourly palettes
- `game/src/world.js` — which fish bites this cast, and what it's worth
- `game/src/fish.js` — one canvas portrait painter per species
- `game/src/render.js` — sky, hills, water, dock, angler, line, panels
- `game/src/main.js` — the day loop and the fight on the line
- `game/src/input.js` — keyboard/mouse as hold, press, pointer
- `game/src/audio.js` — synthesized lake bed and sound cues
- `game/src/rng.js` — seeded randomness for replayable days

MIT licensed.
