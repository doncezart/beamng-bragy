# bragy - Drag Timing Counter

<p align="center">
  <img src="bragy.png" width="96" alt="bragy" />
  <br><br>
  <b style="color:#30e830;font-size:1.8em;letter-spacing:2px;">bragy</b><br>
  <span style="color:#9aa0a6;">Dragy-inspired drag timing HUD for BeamNG.drive</span>
</p>

<p align="center">
  <img src="https://i.imgur.com/uuYrusH.jpeg" width="560" style="border-radius:8px;" alt="bragy showcase" />
</p>

<p align="center">
  <a href="https://youtu.be/kK3CqryxFGA">
    <img src="assets/showcase.jpg" width="560" style="border-radius:8px;" alt="▶ Watch the showcase on YouTube" />
  </a>
</p>

A modular drag-timing overlay for **BeamNG.drive**: a big run timer, speed &
distance split strips, a launch-light Christmas tree, speed & g-force rings, a
driver card and an inclinometer - all in one full-screen HUD, inspired by the
real **Dragy** GPS timer.

- **Author:** doncezar · **License:** CC BY-NC-SA 4.0 · **Target:** BeamNG.drive 0.39

## Table of contents

- [Features](#features) · [Install](#install) · [Usage](#usage) · [Settings](#settings) · [Architecture](#architecture) · [Development](#development) · [Compatibility](#compatibility)

---

## Features

| | |
|---|---|
| 🚦 **Launch-light mode** | 2 red → 3 amber → <b style="color:#30e830">green</b> tree, one light every 0.5 s, plus <b>reaction time</b> |
| ⏱ **Run timer** | <b style="color:#30e830">Automatic</b> (starts on movement) or <b style="color:#ffc53d">launch-light</b>; ends when the car stops or your <b>stop-at</b> marker hits |
| 🎯 **Speed ring** | fills toward 60 mph - <b style="color:#30e830">green</b> → <b style="color:#ffc53d">amber</b> → <b style="color:#ff3b30">red</b> |
| ⚡ **G-force ring** | longitudinal g - <b style="color:#30e830">green</b> accel / <b style="color:#ff3b30">red</b> decel, 0–2 g |
| 📊 **Split strips** | standing (0–100, 0–200, 0–300 km/h…), in-gear splits (60–100…), distance (60 ft → 1 mi), rolling starts - each with <b>time + trap speed</b> |
| 📐 **Inclinometer** | pitch / grade readout |
| 🪪 **Driver card** | your name + vehicle + thumbnail |
| 🧩 **Modular** | show / hide any component (the run timer is always on — it hosts the settings menu) |

## Install

### Option A - release zip (recommended)

Drop the **`.zip` into your mods folder** - no extraction needed:

- **Windows:** `C:\Users\<you>\Documents\BeamNG.drive\<version>\mods\`
- **Linux:** `~/.local/share/BeamNG/BeamNG.drive/<version>/mods/`

### Option B - unpacked mod

```
<userfolder>/0.39/mods/unpacked/bragy/ui/modules/apps/bragy/
```

### Option C - manual (no mod)

```
<userfolder>/ui/modules/apps/bragy/
```

### Enable in-game

Open the **UI Apps** menu (the **+ / Apps** button, top-right of the HUD), find
**bragy**, and click to add it. It loads as a **full-screen overlay**.

## Usage

| Action | How |
|---|---|
| **Stop** a run | Click the **timer box** |
| **Reset** / re-arm | Click the **timer box** again |
| **Open settings** | Click the **bragy logo** (top of the main box) |
| **Close settings** | **✕** or click outside the panel |

- **Automatic mode** - the timer starts the moment the car moves and ends after ~1 s at rest (or at your **stop-at** marker).
- **Launch-light mode** - rev past **50% of the rev limit** (or click the timer) to arm the tree; the run starts on <b style="color:#30e830">green</b>. Reaction time is always shown.
- **Resetting timers** - click once to **stop**, click again to **reset**. Switching vehicle or pressing **Reset Vehicle** clears the run and all strips automatically.

## Settings

Open via the **bragy logo**. All settings persist in `localStorage` (`bragy.settings`) and survive restarts.

| Section | Options |
|---|---|
| **Launch mode** | Automatic / Launch light |
| **Units** | Game / Metric / Imperial (+ *show both*, km/h + mph) |
| **Components** | Speed, G-force, Driver card, Inclinometer (run timer is always on) |
| **Timers** | any speed / distance / rolling split, on or off |
| **Stop timer** | which marker ends the run (default **1/4 mi**) |
| **Max range** | speed / g-force / incline full-scale |
| **Profile** | your driver name (on-screen keyboard - in-game keys drive the car, so a native input can't be used) |

## Architecture

5 independent components, each a self-contained Vue SFC that subscribes to its
own streams - so you can show only what you want. The **run timer** (main box +
settings menu) is always shown; the other four can be toggled.

```
ui/modules/apps/bragy/
├── app.json          # BeamNG app manifest (full-screen 1920×1080, interactive)
├── app.vue           # shell - mounts components by settings.visible.*
├── components/
│   ├── MainTimer.vue # timer + launch lights + split strips + settings popover
│   ├── SpeedRing.vue # speed ring (bottom-left)
│   ├── GForceRing.vue# g-force ring
│   ├── DriverCard.vue# driver card
│   └── InclineRing.vue # inclinometer
├── core/
│   ├── timers.js     # TimerEngine - pure timing state machines (no Vue)
│   ├── settings.js   # reactive settings store (localStorage-backed)
│   └── units.js      # unit conversion + game-unit passthrough
└── mockdata/         # dev-only test frames (not shipped in the release zip)
```

### Streams used

| Stream | Used for |
|---|---|
| `electrics.airspeed` | ground/road speed for timing + rings (m/s) |
| `sensors.position` | distance integration (speed × dt) |
| `engineInfo[1]` / `[4]` | rev limit (auto-arm threshold) / current RPM |

### GUI events used

| Event | Used for |
|---|---|
| `VehicleReset` / `VehicleChange` | clear the run + strips |

## Development

- **Mock data:** `ui/modules/apps/bragy/mockdata/quarter-mile-metric.json` - a staged 1/4-mile launch, 661 frames @ 50 ms (0–100 km/h ~3.0 s, 1/4 mi ~10.4 s @ 223 km/h). Regenerated with `/tmp/gen-bragy-mock.js`.
- **Engine test:** `/tmp/test-bragy-engine.mjs` exercises `TimerEngine` headless.
- **Building the release zip:** `python3 /home/cezar/beamngui/build_zips.py` → `release/bragy_beamngui.zip` (packages `ui/` + `mod.json`, excludes `mockdata/`).

## Compatibility

- Times true **airspeed** - wheelspin can't fake your splits.
- Works in vanilla BeamNG - <b>no other mods or Lua scripts required</b>.

## License

[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) - © doncezar. Share and adapt with attribution, non-commercially, share-alike.
