// bragy — reactive settings store (localStorage-backed)
//
// Holds the launch mode, unit override, per-timer enable toggles and the
// show/hide flags for each of the 5 components. A null "enabled" set means
// "all timers enabled" so defaults are just all-on.

import { reactive } from "vue"
import {
  SPEED_TIMERS_METRIC,
  SPEED_TIMERS_IMPERIAL,
  DISTANCE_TIMERS,
  ROLLING_TIMERS,
} from "./timers.js"

const STORAGE_KEY = "bragy.settings"
const STORAGE_VERSION = 2 // bumped when defaults change (enabled set / stop-at / max range)

export const settings = reactive({
  launchMode: "automatic", // "automatic" | "launch"
  unitsMode: "auto", // "auto" | "metric" | "imperial"
  username: "", // custom driver name shown by C4 ("" = auto-detect)
  stopAtTimer: "d-1-4mi", // stop the run when the 1/4 mile is hit (default)
  maxSpeed: 100, // km/h — speed ring colored-disk full scale (user-adjustable)
  maxG: 2, // g — g ring full scale
  maxIncline: 30, // degrees — inclinometer full scale
  enabled: {
    metric: ["m-0-100", "m-0-200", "m-0-300"], // 0-100 / 0-200 / 0-300 km/h on
    imperial: ["i-0-60", "i-0-130", "i-0-200"], // their mph twins
    distance: ["d-1-8mi", "d-1-4mi"], // 1/8 mi + 1/4 mi on
    rolling: [], // none on by default
  },
  dualUnits: false, // show both metric + imperial labels (secondary in parens, gray)
  visible: {
    timer: true,
    speed: true,
    gforce: true,
    driver: true,
    incline: true,
  },
})

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const s = JSON.parse(raw)
    const fresh = s.version === STORAGE_VERSION
    if (s.launchMode === "automatic" || s.launchMode === "launch") settings.launchMode = s.launchMode
    if (["auto", "metric", "imperial"].includes(s.unitsMode)) settings.unitsMode = s.unitsMode
    if (typeof s.username === "string") settings.username = s.username
    if (typeof s.dualUnits === "boolean") settings.dualUnits = s.dualUnits
    if (s.visible && typeof s.visible === "object") {
      Object.assign(settings.visible, s.visible)
      // The timer is always on (it hosts the settings menu), so ignore any
      // stored value that tried to turn it off.
      settings.visible.timer = true
    }
    // Fields whose defaults changed at v2 (enabled set, stop-at, max ranges)
    // are only honored from saves that already knew them.
    if (fresh) {
      if (typeof s.stopAtTimer === "string") settings.stopAtTimer = s.stopAtTimer
      if (s.enabled && typeof s.enabled === "object") Object.assign(settings.enabled, s.enabled)
      if (Number.isFinite(Number(s.maxSpeed)) && Number(s.maxSpeed) > 0) settings.maxSpeed = Number(s.maxSpeed)
      if (Number.isFinite(Number(s.maxG)) && Number(s.maxG) > 0) settings.maxG = Number(s.maxG)
      if (Number.isFinite(Number(s.maxIncline)) && Number(s.maxIncline) > 0) settings.maxIncline = Number(s.maxIncline)
    }
  } catch (e) {
    /* ignore corrupt settings */
  }
}

export function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, version: STORAGE_VERSION }))
  } catch (e) {
    /* ignore */
  }
}

// ---- timer list helpers (unit-aware) ----

export function speedTimerList() {
  return settings.unitsMode === "imperial" ? SPEED_TIMERS_IMPERIAL : SPEED_TIMERS_METRIC
}
export function distanceTimerList() {
  return DISTANCE_TIMERS
}
export function rollingTimerList() {
  return ROLLING_TIMERS
}
export function speedSetKey() {
  return settings.unitsMode === "imperial" ? "imperial" : "metric"
}

export function isEnabled(key, id) {
  const set = settings.enabled[key]
  return set === null || set.includes(id)
}

export function toggleTimer(key, id) {
  const all =
    key === "metric"
      ? SPEED_TIMERS_METRIC
      : key === "imperial"
        ? SPEED_TIMERS_IMPERIAL
        : key === "distance"
          ? DISTANCE_TIMERS
          : ROLLING_TIMERS
  const allIds = all.map(t => t.id)
  const cur = settings.enabled[key]
  let next
  if (cur === null) next = allIds.filter(x => x !== id)
  else if (cur.includes(id)) next = cur.filter(x => x !== id)
  else next = [...cur, id]
  // Normalize back to null when everything is enabled again.
  settings.enabled[key] = next.length === allIds.length ? null : next
  saveSettings()
}

// Active timer defs for the engine (labels resolved for the current units;
// `sub` carries the secondary unit label in parens when dualUnits is on.
// Distance labels follow the unit system too — metric shows meters, imperial
// shows the conventional ft/mi name.)
export function activeTimers() {
  const imp = settings.unitsMode === "imperial"
  const dual = settings.dualUnits
  const out = []
  const setKey = speedSetKey()
  for (const t of speedTimerList()) {
    if (!isEnabled(setKey, t.id)) continue
    out.push({
      id: t.id,
      kind: "speed",
      start: t.start,
      end: t.end,
      label: t.label,
      sub: dual ? `(${t.twin})` : null,
    })
  }
  for (const t of ROLLING_TIMERS) {
    if (!isEnabled("rolling", t.id)) continue
    const primary = imp ? t.labelImperial : t.labelMetric
    const secondary = imp ? t.labelMetric : t.labelImperial
    out.push({
      id: t.id,
      kind: "rolling",
      start: t.start,
      end: t.end,
      label: primary,
      sub: dual ? `(${secondary})` : null,
    })
  }
  for (const t of DISTANCE_TIMERS) {
    if (!isEnabled("distance", t.id)) continue
    const primary = imp ? t.label : t.altMetric
    const secondary = imp ? t.altMetric : t.label
    out.push({
      id: t.id,
      kind: "distance",
      meters: t.meters,
      label: primary,
      sub: dual ? `(${secondary})` : null,
    })
  }
  return out
}
