// bragy — unit conversion & formatting helpers (Game / Metric / Imperial)
//
// "auto" follows the game's unit system via a callback wired by app.vue
// (same pattern as SubtleUI's wireThroughUnitSystem). Metric/imperial force
// fixed conversions so the UI is self-consistent regardless of the game.

let gameUnits = null // (val, funcName) => { val, unit } — wired from useBridge().units

export function setGameUnits(cb) {
  gameUnits = cb || null
}

const SPEED_FORCED = {
  metric: v => ({ val: v * 3.6, unit: "km/h" }),
  imperial: v => ({ val: v * 2.2369362921, unit: "mph" }),
}
const TEMP_FORCED = {
  metric: c => ({ val: c, unit: "°C" }),
  imperial: c => ({ val: (c * 9) / 5 + 32, unit: "°F" }),
}
const LENGTH_FORCED = {
  metric: m => ({ val: m, unit: "m" }),
  imperial: m => ({ val: m * 3.280839895, unit: "ft" }),
}
const FORCED = { speed: SPEED_FORCED, temperature: TEMP_FORCED, length: LENGTH_FORCED }

// mode: "auto" | "metric" | "imperial" — func: "speed" | "temperature" | "length"
export function convert(mode, func, val) {
  if (mode === "auto") {
    if (gameUnits) {
      try {
        const r = gameUnits(val, func)
        if (r && isFinite(Number(r.val))) return { val: Number(r.val), unit: r.unit }
      } catch (e) {
        /* fall through to metric */
      }
    }
    mode = "metric"
  }
  const f = FORCED[func] && FORCED[func][mode]
  if (f) return f(Number(val) || 0)
  return { val: Number(val) || 0, unit: "" }
}

export function fmtSpeed(mps, mode, decimals = 0) {
  const r = convert(mode, "speed", mps)
  return { text: fmt(r.val, decimals), unit: r.unit }
}

export function fmtTemp(celsius, mode, decimals = 0) {
  const r = convert(mode, "temperature", celsius)
  return { text: fmt(r.val, decimals), unit: r.unit }
}

export function fmt(v, d = 2) {
  const n = Number(v)
  return isFinite(n) ? n.toFixed(d) : "-"
}

export function isImperial(mode) {
  return mode === "imperial"
}
