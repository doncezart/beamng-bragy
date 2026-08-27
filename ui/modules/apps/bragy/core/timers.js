// bragy — timer definitions + the drag timing engine (pure logic, no Vue)
//
// The engine is fed speed (m/s) + horizontal position every stream frame and
// drives a small state machine (automatic or launch-light mode). Completed
// timers are reported through the onEvent callback so the UI can render
// strips as they happen.

export const KMH = 1 / 3.6
export const MPH = 1 / 2.2369362921

// ---- movement thresholds ----
export const LAUNCH_SPEED = 0.6 // m/s — car is "launched"
export const IDLE_SPEED = 0.3 // m/s — car is "at rest"
export const AUTO_STOP = 1.0 // s at rest before an automatic pass ends
export const TREE_INTERVAL = 500 // ms between launch lights
export const TREE_DOTS = 6 // 2 red + 3 amber + 1 green
export const TREE_COLORS = ["red", "red", "amber", "amber", "amber", "green"]

// ---- speed timers — metric set (km/h), grouped standing (0→X) vs splits (X→Y) ----
// `twin` = the equivalent label in the OTHER system, shown when dual units are on.
export const SPEED_TIMERS_METRIC = [
  // standing — 0 → X
  { id: "m-0-60", start: 0, end: 60 * KMH, label: "0–60 km/h", group: "standing", twin: "0–37 mph" },
  { id: "m-0-100", start: 0, end: 100 * KMH, label: "0–100 km/h", group: "standing", twin: "0–60 mph" },
  { id: "m-0-120", start: 0, end: 120 * KMH, label: "0–120 km/h", group: "standing", twin: "0–75 mph" },
  { id: "m-0-160", start: 0, end: 160 * KMH, label: "0–160 km/h", group: "standing", twin: "0–100 mph" },
  { id: "m-0-200", start: 0, end: 200 * KMH, label: "0–200 km/h", group: "standing", twin: "0–124 mph" },
  { id: "m-0-250", start: 0, end: 250 * KMH, label: "0–250 km/h", group: "standing", twin: "0–155 mph" },
  { id: "m-0-300", start: 0, end: 300 * KMH, label: "0–300 km/h", group: "standing", twin: "0–186 mph" },
  { id: "m-0-350", start: 0, end: 350 * KMH, label: "0–350 km/h", group: "standing", twin: "0–217 mph" },
  { id: "m-0-400", start: 0, end: 400 * KMH, label: "0–400 km/h", group: "standing", twin: "0–249 mph" },
  // splits — X → Y
  { id: "m-60-100", start: 60 * KMH, end: 100 * KMH, label: "60–100 km/h", group: "split", twin: "37–62 mph" },
  { id: "m-100-150", start: 100 * KMH, end: 150 * KMH, label: "100–150 km/h", group: "split", twin: "62–93 mph" },
  { id: "m-100-200", start: 100 * KMH, end: 200 * KMH, label: "100–200 km/h", group: "split", twin: "62–124 mph" },
  { id: "m-150-200", start: 150 * KMH, end: 200 * KMH, label: "150–200 km/h", group: "split", twin: "93–124 mph" },
  { id: "m-200-300", start: 200 * KMH, end: 300 * KMH, label: "200–300 km/h", group: "split", twin: "124–186 mph" },
  { id: "m-250-300", start: 250 * KMH, end: 300 * KMH, label: "250–300 km/h", group: "split", twin: "155–186 mph" },
  { id: "m-300-400", start: 300 * KMH, end: 400 * KMH, label: "300–400 km/h", group: "split", twin: "186–249 mph" },
]

// ---- speed timers — imperial set (mph), grouped standing (0→X) vs splits (X→Y) ----
// `twin` = the equivalent label in the OTHER system, shown when dual units are on.
export const SPEED_TIMERS_IMPERIAL = [
  // standing — 0 → X
  { id: "i-0-30", start: 0, end: 30 * MPH, label: "0–30 mph", group: "standing", twin: "0–48 km/h" },
  { id: "i-0-60", start: 0, end: 60 * MPH, label: "0–60 mph", group: "standing", twin: "0–97 km/h" },
  { id: "i-0-80", start: 0, end: 80 * MPH, label: "0–80 mph", group: "standing", twin: "0–129 km/h" },
  { id: "i-0-100", start: 0, end: 100 * MPH, label: "0–100 mph", group: "standing", twin: "0–161 km/h" },
  { id: "i-0-130", start: 0, end: 130 * MPH, label: "0–130 mph", group: "standing", twin: "0–209 km/h" },
  { id: "i-0-200", start: 0, end: 200 * MPH, label: "0–200 mph", group: "standing", twin: "0–322 km/h" },
  { id: "i-0-250", start: 0, end: 250 * MPH, label: "0–250 mph", group: "standing", twin: "0–402 km/h" },
  // splits — X → Y
  { id: "i-30-60", start: 30 * MPH, end: 60 * MPH, label: "30–60 mph", group: "split", twin: "48–97 km/h" },
  { id: "i-60-130", start: 60 * MPH, end: 130 * MPH, label: "60–130 mph", group: "split", twin: "97–209 km/h" },
  { id: "i-100-150", start: 100 * MPH, end: 150 * MPH, label: "100–150 mph", group: "split", twin: "161–241 km/h" },
  { id: "i-130-200", start: 130 * MPH, end: 200 * MPH, label: "130–200 mph", group: "split", twin: "209–322 km/h" },
  { id: "i-150-200", start: 150 * MPH, end: 200 * MPH, label: "150–200 mph", group: "split", twin: "241–322 km/h" },
  { id: "i-200-250", start: 200 * MPH, end: 250 * MPH, label: "200–250 mph", group: "split", twin: "322–402 km/h" },
]

// ---- rolling-start timers (same physical thresholds, per-unit labels) ----
// Sensible roll-on tests (a 5→60 km/h roll is near-standstill, so it's gone).
export const ROLLING_TIMERS = [
  { id: "r-5-100", start: 5 * KMH, end: 100 * KMH, labelMetric: "5–100 km/h", labelImperial: "3–62 mph" },
  { id: "r-10-100", start: 10 * KMH, end: 100 * KMH, labelMetric: "10–100 km/h", labelImperial: "6–62 mph" },
  { id: "r-20-100", start: 20 * KMH, end: 100 * KMH, labelMetric: "20–100 km/h", labelImperial: "12–62 mph" },
  { id: "r-5-150", start: 5 * KMH, end: 150 * KMH, labelMetric: "5–150 km/h", labelImperial: "3–93 mph" },
  { id: "r-10-150", start: 10 * KMH, end: 150 * KMH, labelMetric: "10–150 km/h", labelImperial: "6–93 mph" },
  { id: "r-5-200", start: 5 * KMH, end: 200 * KMH, labelMetric: "5–200 km/h", labelImperial: "3–124 mph" },
]

// ---- distance timers (unit-independent events) ----
export const DISTANCE_TIMERS = [
  { id: "d-60ft", meters: 18.288, label: "60 ft", altMetric: "18 m" },
  { id: "d-330ft", meters: 100.584, label: "330 ft", altMetric: "101 m" },
  { id: "d-1000ft", meters: 304.8, label: "1000 ft", altMetric: "305 m" },
  { id: "d-1-8mi", meters: 201.168, label: "1/8 mi", altMetric: "201 m" },
  { id: "d-1-4mi", meters: 402.336, label: "1/4 mi", altMetric: "402 m" },
  { id: "d-1-3mi", meters: 536.448, label: "1/3 mi", altMetric: "536 m" },
  { id: "d-1-2mi", meters: 804.672, label: "1/2 mi", altMetric: "805 m" },
  { id: "d-1km", meters: 1000, label: "1 km", altMetric: "0.62 mi" },
  { id: "d-1mi", meters: 1609.344, label: "1 mi", altMetric: "1.61 km" },
]

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export class TimerEngine {
  // opts: { mode, getTimers, onEvent }
  //   mode     — "automatic" | "launch"
  //   getTimers — () => [{id, kind:'speed'|'rolling'|'distance', start, end | meters, label}]
  //   onEvent  — (evt) => void   evt: {type, ...}
  constructor(opts) {
    this.mode = opts.mode
    this.getTimers = opts.getTimers || (() => [])
    this.onEvent = opts.onEvent || (() => {})
    this.reset()
  }

  reset() {
    this.state = "idle" // idle | countdown | green | running | stopped
    this.t0 = 0 // run start (ms)
    this.greenAt = 0 // green light (ms)
    this.armedAt = 0 // tree armed (ms)
    this.lastNow = 0
    this.elapsed = 0 // displayed run timer (s)
    this.launchPos = { x: 0, z: 0 }
    this.stoppedAtRest = 0
    this.dotIndex = -1
    this.distAccum = 0
    this.lastResetAt = 0
    this.crossedStart = {} // id -> ms (speed start-threshold crossing)
    this.done = {} // id -> true
    this.strips = [] // completed strips (current run)
    this.reaction = null // s
    this.runId = 0
  }

  // ---- public ----

  feed(speed, pos, now) {
    const dtMs = this.lastNow ? Math.max(0, Math.min(500, now - this.lastNow)) : 16
    this.lastNow = now
    const dtS = dtMs / 1000
    if (this.mode === "launch") this.feedLaunch(speed, pos, now, dtS)
    else this.feedAutomatic(speed, pos, now, dtMs, dtS)
  }

  // Click on the timer box — behavior depends on mode + state.
  click() {
    if (this.mode === "launch") return this.clickLaunch()
    if (this.state === "running") {
      this.state = "stopped"
      this.onEvent({ type: "stopped" })
    } else if (this.state === "stopped") {
      this.resetAll()
    }
  }

  // Freeze the run timer — used by the "stop at" marker (settings.stopAtTimer).
  stop() {
    if (this.state === "running") {
      this.state = "stopped"
      this.onEvent({ type: "stopped" })
    }
  }

  // ---- automatic mode ----
  feedAutomatic(speed, pos, now, dtMs, dtS) {
    switch (this.state) {
      case "idle":
        if (speed > LAUNCH_SPEED) this.startRun(now, pos)
        break
      case "running":
        this.elapsed = (now - this.t0) / 1000
        this.checkTimers(speed, now, dtS)
        // auto-end the pass when the car is back at rest
        if (speed < IDLE_SPEED) {
          this.stoppedAtRest += dtMs
          if (this.stoppedAtRest >= AUTO_STOP * 1000) this.finishRun()
        } else {
          this.stoppedAtRest = 0
        }
        break
      case "stopped":
        break // frozen until the user clicks to reset
    }
  }

  // ---- launch-light mode ----
  feedLaunch(speed, pos, now, dtS) {
    switch (this.state) {
      case "idle":
        break
      case "countdown": {
        const lit = Math.floor((now - this.armedAt) / TREE_INTERVAL)
        while (lit > this.dotIndex && this.dotIndex < TREE_DOTS - 1) {
          this.dotIndex++
          this.onEvent({ type: "dot", index: this.dotIndex })
        }
        if (this.dotIndex >= TREE_DOTS - 1) {
          this.state = "green"
          this.greenAt = now
          this.onEvent({ type: "tree", phase: "green" })
        }
        // jump start — moving before green cancels the tree
        if (speed > LAUNCH_SPEED) {
          this.onEvent({ type: "jumpstart" })
          this.resetAll()
        }
        break
      }
      case "green":
        if (speed > LAUNCH_SPEED) {
          this.reaction = (now - this.greenAt) / 1000
          this.startRun(now, pos)
          this.emitStrip({ id: "reaction", label: "Reaction time", sub: null, time: this.reaction, kind: "reaction" })
          this.onEvent({ type: "reaction", time: this.reaction })
        }
        break
      case "running":
        this.elapsed = (now - this.t0) / 1000
        this.checkTimers(speed, now, dtS)
        break
      case "stopped":
        break
    }
  }

  // Arm the launch-light tree. Used by the manual timer click AND the
  // automatic rev-based stage (revved above 50% of the rev limit).
  arm() {
    if (this.mode !== "launch" || this.state !== "idle") return
    this.state = "countdown"
    this.dotIndex = -1
    this.armedAt = performance.now() // same clock as feed()
    this.onEvent({ type: "tree", phase: "countdown" })
  }

  clickLaunch() {
    switch (this.state) {
      case "idle":
        this.arm()
        break
      case "countdown":
      case "green":
        this.resetAll() // cancel
        break
      case "running":
        this.state = "stopped"
        this.onEvent({ type: "stopped" })
        break
      case "stopped":
        this.resetAll()
        break
    }
  }

  // ---- internals ----

  startRun(now, pos) {
    this.runId++
    this.t0 = now
    this.elapsed = 0
    this.stoppedAtRest = 0
    this.distAccum = 0
    this.launchPos = { x: pos && pos.x != null ? pos.x : 0, z: pos && pos.z != null ? pos.z : 0 }
    this.crossedStart = {}
    this.done = {}
    this.strips = []
    this.timers = this.getTimers()
    this.state = "running"
    this.onEvent({ type: "runstart", runId: this.runId })
  }

  finishRun() {
    this.state = "idle"
    this.elapsed = 0
    this.onEvent({ type: "runend" })
  }

  resetAll() {
    this.state = "idle"
    this.elapsed = 0
    this.dotIndex = -1
    this.strips = []
    this.reaction = null
    this.lastResetAt = performance.now() // lets the UI suppress instant re-arm
    this.onEvent({ type: "reset" })
  }

  emitStrip(strip) {
    this.strips.push(strip)
    this.onEvent({ type: "strip", ...strip })
  }

  checkTimers(speed, now, dtS) {
    // Distance is derived by integrating speed over time — robust even when
    // the position stream is missing/unreliable (speed is airspeed = true
    // vehicle speed, so the integral is the true distance covered).
    this.distAccum += Math.max(0, speed) * dtS
    const dist = this.distAccum

    for (const t of this.timers) {
      if (this.done[t.id]) continue
      if (t.kind === "distance") {
        if (dist >= t.meters) {
          this.done[t.id] = true
          this.emitStrip({
            id: t.id,
            label: t.label,
            sub: t.sub || null,
            time: (now - this.t0) / 1000,
            trapSpeed: speed,
            kind: "distance",
          })
        }
      } else {
        // speed / rolling interval
        if (speed >= t.end) {
          this.done[t.id] = true
          let startMs = this.t0
          if (t.start > 0) {
            if (this.crossedStart[t.id] == null) this.crossedStart[t.id] = now // crossed both in one frame
            startMs = this.crossedStart[t.id]
          }
          this.emitStrip({ id: t.id, label: t.label, sub: t.sub || null, time: (now - startMs) / 1000, kind: "speed" })
        } else if (t.start > 0 && this.crossedStart[t.id] == null && speed >= t.start) {
          this.crossedStart[t.id] = now
        }
      }
    }
  }
}
