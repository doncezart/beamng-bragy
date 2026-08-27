<template>
  <div class="main-box">
    <!-- Logo strip — clicking opens the settings menu -->
    <div
      class="logo-strip"
      role="button"
      tabindex="0"
      :title="settingsOpen ? 'Close settings' : 'Open settings'"
      @click="toggleSettings"
      @keydown.enter="toggleSettings"
    >
      <span class="logo">bragy</span>
    </div>

    <!-- Timer box — clicking controls the timer (stop / reset / arm tree) -->
    <div
      class="timer-box"
      role="button"
      tabindex="0"
      :class="{ stopped: state === 'stopped' }"
      @click="onTimerClick"
      @keydown.enter="onTimerClick"
    >
      <span class="timer-row"><span class="timer-value">{{ timerText }}</span><span class="timer-unit">s</span></span>
    </div>

    <!-- Strips: launch-light row (before the first strip) then timed strips -->
    <div v-if="showLights || strips.length" class="strips">
      <div v-if="showLights" class="strip lights-row">
        <div
          v-for="(dot, i) in dots"
          :key="i"
          class="light"
          :class="dotClass(i)"
        ></div>
      </div>
      <div v-for="(s, i) in strips" :key="s.id + '-' + i" class="strip" :class="'kind-' + s.kind">
        <span class="strip-dot"></span>
        <span class="strip-name">
          <span class="strip-label">{{ s.label }}</span>
          <span v-if="s.sub" class="strip-sub">{{ s.sub }}</span>
        </span>
        <span class="strip-time">
          <span class="strip-t">{{ fmt(s.time) }} s</span>
          <span v-if="s.kind === 'distance'" class="strip-trap">{{ trapText(s) }}</span>
        </span>
      </div>
    </div>

  </div>

  <!-- Settings popover — TELEPORTED to <body> so it is NOT inside the
       pointer-events:none app root (which breaks CEF typing focus / text
       input) nor clipped by .main-box. Fixed = full viewport; scrollable
       panel with a sticky ✕ close. -->
  <Teleport to="body">
    <div v-if="settingsOpen" class="settings-backdrop" @click.self="settingsOpen = false">
      <div class="settings-panel">
        <div class="settings-head">
          <span class="settings-title">bragy · settings</span>
          <button class="settings-close" @click="settingsOpen = false">✕</button>
        </div>
        <div class="settings-body">
          <div class="section">
            <div class="sec-title">LAUNCH MODE</div>
            <div class="seg">
              <button :class="{ on: settings.launchMode === 'automatic' }" @click="setMode('automatic')">Automatic</button>
              <button :class="{ on: settings.launchMode === 'launch' }" @click="setMode('launch')">Launch light</button>
            </div>
          </div>

          <div class="section">
            <div class="sec-title">UNITS</div>
            <div class="seg">
              <button
                v-for="u in UNIT_OPTIONS"
                :key="u.key"
                :class="{ on: settings.unitsMode === u.key }"
                @click="setUnits(u.key)"
              >{{ u.label }}</button>
            </div>
            <label class="check dual-check">
              <input type="checkbox" :checked="settings.dualUnits" @change="toggleDual" />
              <span>Show both units (km/h + mph)</span>
            </label>
          </div>

          <div class="section">
            <div class="sec-title">COMPONENTS</div>
            <div class="grid">
              <label v-for="c in COMP_OPTIONS" :key="c.key" class="check">
                <input type="checkbox" :checked="settings.visible[c.key]" @change="toggleComp(c.key)" />
                <span>{{ c.label }}</span>
              </label>
            </div>
          </div>

          <div class="section">
            <div class="sec-title">TIMERS</div>
            <div class="group">
              <div class="grp-title">SPEED · STANDING 0 → X ({{ speedUnitLabel }})</div>
              <div class="grid">
                <label v-for="t in speedStanding" :key="t.id" class="check">
                  <input type="checkbox" :checked="isEnabled(speedSetKey(), t.id)" @change="toggleTimer(speedSetKey(), t.id)" />
                  <span>{{ t.label }}<span v-if="settings.dualUnits" class="chk-sub">{{ t.twin }}</span></span>
                </label>
              </div>
            </div>
            <div class="group">
              <div class="grp-title">SPEED · SPLITS X → Y ({{ speedUnitLabel }})</div>
              <div class="grid">
                <label v-for="t in speedSplits" :key="t.id" class="check">
                  <input type="checkbox" :checked="isEnabled(speedSetKey(), t.id)" @change="toggleTimer(speedSetKey(), t.id)" />
                  <span>{{ t.label }}<span v-if="settings.dualUnits" class="chk-sub">{{ t.twin }}</span></span>
                </label>
              </div>
            </div>
            <div class="group">
              <div class="grp-title">DISTANCE</div>
              <div class="grid">
                <label v-for="t in distanceTimerList()" :key="t.id" class="check">
                  <input type="checkbox" :checked="isEnabled('distance', t.id)" @change="toggleTimer('distance', t.id)" />
                  <span>{{ distanceLabel(t) }}</span>
                </label>
              </div>
            </div>
            <div class="group">
              <div class="grp-title">ROLLING</div>
              <div class="grid">
                <label v-for="t in rollingTimerList()" :key="t.id" class="check">
                  <input type="checkbox" :checked="isEnabled('rolling', t.id)" @change="toggleTimer('rolling', t.id)" />
                  <span>{{ rollingLabel(t) }}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="sec-title">STOP TIMER</div>
            <div class="stop-list">
              <button
                v-for="t in stopOptions"
                :key="t.id"
                class="stop-row"
                :class="{ on: settings.stopAtTimer === t.id }"
                @click="toggleStopAt(t.id)"
              >{{ t.label }}</button>
              <button
                class="stop-row none"
                :class="{ on: settings.stopAtTimer === '' }"
                @click="toggleStopAt('')"
              >None (stop manually)</button>
            </div>
          </div>

          <div class="section">
            <div class="sec-title">MAX RANGE</div>
            <div class="range-row">
              <span class="range-label">Speed</span>
              <button class="step-btn" @click="stepSpeedMax(-20)">−</button>
              <span class="range-val">{{ speedMaxDisplay }} {{ speedMaxUnit }}</span>
              <button class="step-btn" @click="stepSpeedMax(20)">+</button>
            </div>
            <div class="range-row">
              <span class="range-label">G-force</span>
              <button class="step-btn" @click="stepGMax(-0.5)">−</button>
              <span class="range-val">{{ settings.maxG }} g</span>
              <button class="step-btn" @click="stepGMax(0.5)">+</button>
            </div>
            <div class="range-row">
              <span class="range-label">Incline</span>
              <button class="step-btn" @click="stepInclineMax(-5)">−</button>
              <span class="range-val">{{ settings.maxIncline }}°</span>
              <button class="step-btn" @click="stepInclineMax(5)">+</button>
            </div>
          </div>

          <div class="section">
            <div class="sec-title">PROFILE</div>
            <div class="name-display">{{ settings.username || "DRIVER (auto)" }}</div>
            <div class="kb">
              <button v-for="ch in kbChars" :key="ch" class="kb-key" @click="typeChar(ch)">{{ capsLock && /[a-z]/.test(ch) ? ch.toUpperCase() : ch }}</button>
              <button class="kb-key caps" :class="{ on: capsLock }" @click="toggleCaps">Caps</button>
              <button class="kb-key sp" @click="typeChar(' ')">Space</button>
              <button class="kb-key del" @click="deleteChar">⌫</button>
              <button class="kb-key clr" @click="clearName">Clear</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue"
import { useStreams, useEvents } from "@/services/events"
import { TREE_COLORS, TimerEngine } from "../core/timers.js"
import {
  settings,
  loadSettings,
  saveSettings,
  activeTimers,
  speedTimerList,
  distanceTimerList,
  rollingTimerList,
  speedSetKey,
  isEnabled,
  toggleTimer,
} from "../core/settings.js"
import { fmt, fmtSpeed } from "../core/units.js"

loadSettings()

const events = useEvents()

const UNIT_OPTIONS = [
  { key: "auto", label: "Game" },
  { key: "metric", label: "Metric" },
  { key: "imperial", label: "Imperial" },
]
const COMP_OPTIONS = [
  { key: "timer", label: "Timer" },
  { key: "speed", label: "Speed" },
  { key: "gforce", label: "G-force" },
  { key: "driver", label: "Driver card" },
  { key: "incline", label: "Inclinometer" },
]

const state = ref("idle")
const timerText = ref("0.00")
const strips = ref([])
const dots = ref([0, 0, 0, 0, 0, 0])
const settingsOpen = ref(false)

const speedUnitLabel = computed(() => (settings.unitsMode === "imperial" ? "mph" : "km/h"))
// Speed timers split into two groups in the settings menu (standing vs splits).
const speedStanding = computed(() => speedTimerList().filter(t => t.group === "standing"))
const speedSplits = computed(() => speedTimerList().filter(t => t.group === "split"))
// Enabled timers available for the "stop timer" marker (reaction excluded).
const stopOptions = computed(() => activeTimers().filter(t => t.kind !== "reaction"))
// The launch-lights row lives only in launch mode and is replaced by the
// first timed strip.
const showLights = computed(() => settings.launchMode === "launch" && strips.value.length === 0)
const allGreen = computed(() => dots.value[5] === 1)

function dotClass(i) {
  if (!dots.value[i]) return "off"
  return allGreen.value ? "green" : TREE_COLORS[i]
}

const engine = new TimerEngine({
  mode: settings.launchMode,
  getTimers: () => activeTimers(),
  onEvent: evt => {
    switch (evt.type) {
      case "dot":
        dots.value = dots.value.map((v, i) => (i <= evt.index ? 1 : v))
        break
      case "tree":
        if (evt.phase === "countdown") dots.value = dots.value.map(() => 0)
        else if (evt.phase === "green") dots.value = dots.value.map(() => 1)
        break
      case "strip":
        strips.value = [...engine.strips]
        // "Stop timer" marker: freeze the run clock when the chosen split hits.
        if (evt.id && evt.id === settings.stopAtTimer) engine.stop()
        break
      case "runstart":
        strips.value = []
        timerText.value = "0.00"
        break
      case "runend":
        timerText.value = "0.00"
        break
      case "reset":
        strips.value = []
        dots.value = dots.value.map(() => 0)
        timerText.value = "0.00"
        break
    }
    state.value = engine.state
  },
})

// Switching launch mode mid-session: retarget the engine + start clean.
watch(
  () => settings.launchMode,
  mode => {
    engine.mode = mode
    engine.reset()
    strips.value = []
    dots.value = dots.value.map(() => 0)
    timerText.value = "0.00"
    state.value = engine.state
  }
)

// Live re-label existing strips when units / dual-units change.
watch(
  () => settings.unitsMode + "|" + settings.dualUnits,
  () => {
    const byId = new Map(activeTimers().map(t => [t.id, t]))
    strips.value = strips.value.map(s => {
      const def = byId.get(s.id)
      return def ? { ...s, label: def.label, sub: def.sub } : s
    })
  }
)

function onTimerClick() {
  if (settingsOpen.value) return
  engine.click()
  timerText.value = fmt(engine.elapsed, 2)
  state.value = engine.state
}

function toggleSettings() {
  settingsOpen.value = !settingsOpen.value
}

function setMode(m) {
  settings.launchMode = m
  saveSettings()
}
function setUnits(u) {
  settings.unitsMode = u
  saveSettings()
}
function toggleComp(key) {
  settings.visible[key] = !settings.visible[key]
  saveSettings()
}
function toggleDual() {
  settings.dualUnits = !settings.dualUnits
  saveSettings()
}
// ---- profile name: on-screen keyboard (a native text input can't receive
// keystrokes in-game — BeamNG routes them to the vehicle instead) ----
const kbChars = "abcdefghijklmnopqrstuvwxyz0123456789".split("")
const capsLock = ref(false)
function toggleCaps() {
  capsLock.value = !capsLock.value
}
function typeChar(ch) {
  const name = settings.username || ""
  if (name.length >= 16) return
  const out = capsLock.value && /[a-z]/.test(ch) ? ch.toUpperCase() : ch
  settings.username = name + out
  saveSettings()
}
function deleteChar() {
  settings.username = (settings.username || "").slice(0, -1)
  saveSettings()
}
function clearName() {
  settings.username = ""
  saveSettings()
}

// ---- max range (colored-circle full scale, unit-aware) ----
const speedMaxDisplay = computed(() => {
  const kmh = settings.maxSpeed
  return settings.unitsMode === "imperial" ? Math.round(kmh * 0.621371) : Math.round(kmh)
})
const speedMaxUnit = computed(() => (settings.unitsMode === "imperial" ? "mph" : "km/h"))
function setSpeedMax(displayVal) {
  const n = parseFloat(displayVal)
  if (!isFinite(n) || n <= 0) return
  settings.maxSpeed = settings.unitsMode === "imperial" ? n / 0.621371 : n
  saveSettings()
}
function stepSpeedMax(delta) {
  setSpeedMax(Math.min(400, Math.max(40, speedMaxDisplay.value + delta)))
}
function stepGMax(delta) {
  settings.maxG = Math.min(5, Math.max(0.5, Math.round((settings.maxG + delta) * 2) / 2))
  saveSettings()
}
function stepInclineMax(delta) {
  settings.maxIncline = Math.min(60, Math.max(5, settings.maxIncline + delta))
  saveSettings()
}
function toggleStopAt(id) {
  settings.stopAtTimer = settings.stopAtTimer === id ? "" : (id || "")
  saveSettings()
}
function distanceLabel(t) {
  const imp = settings.unitsMode === "imperial"
  const primary = imp ? t.label : t.altMetric
  return settings.dualUnits ? `${primary} (${imp ? t.altMetric : t.label})` : primary
}
function rollingLabel(t) {
  const imp = settings.unitsMode === "imperial"
  const primary = imp ? t.labelImperial : t.labelMetric
  return settings.dualUnits ? `${primary} (${imp ? t.labelMetric : t.labelImperial})` : primary
}
function trapText(s) {
  const sp = fmtSpeed(s.trapSpeed, settings.unitsMode, 0)
  return `at ${sp.text} ${sp.unit}`
}

// Feed the engine every stream frame (speed + position for distance).
useStreams(["electrics", "sensors", "engineInfo"], streams => {
  const electrics = streams?.electrics
  const sensors = streams?.sensors
  if (!electrics || !sensors) return
  // Ground/road speed — AIRSPEED (matches the speed ring; wheelspeed over-reads
  // on wheelspin and would false-trigger the splits).
  const speed = Number(electrics.airspeed) || 0
  const now = performance.now()
  engine.feed(speed, sensors.position, now)
  // Launch-light auto-arm: revving above 50% of the rev limit stages the tree.
  // The manual timer-click still arms it too. A 1.5 s guard after a manual
  // reset stops the tree instantly re-arming.
  if (settings.launchMode === "launch" && engine.state === "idle" && now - engine.lastResetAt > 1500) {
    const revLimit = Number(streams?.engineInfo?.[1])
    const rpm = Number(streams?.engineInfo?.[4]) || Number(electrics.rpmTacho) || Number(electrics.rpm)
    if (revLimit > 0 && rpm > revLimit * 0.5) engine.arm()
  }
  timerText.value = fmt(engine.elapsed, 2)
  state.value = engine.state
})

// Resetting or swapping the vehicle clears the previous run.
function onVehicleReset() {
  engine.reset()
  strips.value = []
  dots.value = dots.value.map(() => 0)
  timerText.value = "0.00"
  state.value = engine.state
}
onMounted(() => {
  events.on("VehicleReset", onVehicleReset)
  events.on("VehicleChange", onVehicleReset)
})
onUnmounted(() => {
  events.off("VehicleReset", onVehicleReset)
  events.off("VehicleChange", onVehicleReset)
})
</script>

<style scoped>
/* Anchored near the top of the screen and STATIC — strips compound downward
   below it without moving it. Sized at 75% of the design grid (each element is
   individually resized — no root scale). No transform here: a transform would
   become the containing block for overlays and clip them. */
.main-box {
  position: absolute;
  left: calc(50% - 217.5px); /* 435 wide, centered */
  top: 24px;
  width: 435px;
  border-radius: 8px; /* boxy, slightly rounded outer corners */
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); /* subtle, very transparent outline */
  pointer-events: auto;
  background: transparent;
}

/* ---- logo strip (435×30) ---- */
.logo-strip {
  height: 30px;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
}
.logo {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 2px;
  line-height: 1;
  color: #fff; /* lowercase "bragy" */
}

/* ---- timer box (435×150) ---- */
.timer-box {
  height: 150px;
  background: rgba(0, 0, 0, 0.25); /* more transparent black */
  display: flex;
  align-items: center; /* the whole time row is vertically centered */
  justify-content: center;
  cursor: pointer;
  user-select: none;
}
.timer-box.stopped .timer-value {
  color: rgba(255, 255, 255, 0.75);
}
.timer-row {
  display: flex;
  align-items: baseline; /* the "s" sits on the number's baseline */
}
.timer-value {
  font-size: 72px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #fff;
  line-height: 1;
}
.timer-unit {
  font-size: 30px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.6);
  margin-left: 8px;
}

/* ---- strips (435×60 each) ---- */
.strips {
  display: flex;
  flex-direction: column;
  max-height: 420px; /* bounded: older strips scroll under the static header */
  overflow-y: auto;
  scrollbar-width: none;
}
.strips::-webkit-scrollbar {
  display: none;
}
.strip {
  height: 60px;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  box-sizing: border-box;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}
.strip-dot {
  flex: 0 0 auto;
  align-self: center;
  width: 14px;
  height: 14px;
  margin-top: -2px; /* optical centering: digit glyphs sit above the line-box center */
  border-radius: 50%;
  background: hsl(120, 80%, 55%); /* unified green — same hue as the speed ring */
  box-shadow: 0 0 6px rgba(48, 232, 48, 0.6);
}
.strip-name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.strip-sub {
  font-size: 14px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.5);
  margin-left: 8px;
}
.strip-time {
  flex: 0 0 auto;
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.strip-t {
  font-size: 21px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #fff;
}
.strip-trap {
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.6);
}

/* ---- launch lights ---- */
.lights-row {
  justify-content: center;
  gap: 20px;
}
.light {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}
.light.red {
  background: #ff3b30;
  box-shadow: 0 0 10px rgba(255, 59, 48, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.25);
}
.light.amber {
  background: #ffc53d;
  box-shadow: 0 0 10px rgba(255, 197, 61, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.25);
}
.light.green {
  background: hsl(120, 80%, 55%); /* unified green — same hue as the speed ring */
  box-shadow: 0 0 10px rgba(48, 232, 48, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.25);
}

/* ---- settings popover (full-screen sibling, NO darkening) ---- */
.settings-backdrop {
  position: fixed; /* teleported to <body> → covers the whole viewport */
  inset: 0;
  display: flex;
  align-items: flex-start; /* panel starts at the very top of the screen */
  justify-content: center;
  padding-top: 24px; /* same vertical start point as the main timer container (top: 24) */
  z-index: 9999;
  pointer-events: auto;
}
.settings-panel {
  width: 435px;
  max-height: min(540px, 85vh);
  overflow-y: auto;
  background: rgba(10, 11, 15, 0.96);
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15), 0 15px 45px rgba(0, 0, 0, 0.6);
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
  pointer-events: auto;
}
.settings-panel::-webkit-scrollbar {
  width: 6px;
}
.settings-panel::-webkit-scrollbar-track {
  background: transparent;
}
.settings-panel::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.25);
  border-radius: 6px;
}
.settings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  position: sticky;
  top: 0;
  background: rgba(10, 11, 15, 0.98);
  border-radius: 8px 8px 0 0;
}
.settings-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #fff;
}
.settings-close {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 14px;
  line-height: 1;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  cursor: pointer;
  flex: 0 0 auto;
}
.settings-close:hover {
  background: rgba(255, 59, 48, 0.35);
  border-color: rgba(255, 59, 48, 0.6);
}
.settings-body {
  padding: 10px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sec-title {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 0.5);
}
.seg {
  display: flex;
  gap: 6px;
}
.seg button {
  flex: 1;
  padding: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.75);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.seg button.on {
  background: rgba(48, 232, 48, 0.18);
  border-color: rgba(48, 232, 48, 0.5);
  color: hsl(120, 80%, 55%);
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}
.check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  padding: 4px 6px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  min-width: 0;
}
.check > span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1 1 auto;
  min-width: 0;
}
.check input {
  accent-color: hsl(120, 80%, 55%);
  flex: 0 0 auto;
}
.dual-check {
  margin-top: 2px;
}
.chk-sub {
  color: rgba(255, 255, 255, 0.4);
  font-size: 9px;
  margin-left: 4px;
}
.group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}
.grp-title {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 0.4);
}
.name-display {
  padding: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kb {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 4px;
  width: 100%;
}
.kb-key {
  width: 100%;
  min-width: 0;
  padding: 5px 0;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  cursor: pointer;
  box-sizing: border-box;
}
.kb-key:hover {
  background: rgba(255, 255, 255, 0.14);
}
.kb-key.caps {
  grid-column: span 2;
  color: rgba(255, 255, 255, 0.85);
}
.kb-key.caps.on {
  background: rgba(48, 232, 48, 0.18);
  border-color: rgba(48, 232, 48, 0.5);
  color: hsl(120, 80%, 55%);
}
.kb-key.sp {
  grid-column: span 3; /* wide spacebar — fills the bottom row */
  color: #ff9f9f;
}
.kb-key.del,
.kb-key.clr {
  grid-column: span 2;
  color: #ff9f9f;
}
.range-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.range-label {
  flex: 1 1 auto;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.7);
}
.range-val {
  font-size: 13px;
  font-weight: 700;
  min-width: 72px;
  text-align: center;
  color: #fff;
  font-variant-numeric: tabular-nums;
}
.step-btn {
  width: 28px;
  height: 28px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: #fff;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.step-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}
.stop-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  max-height: 220px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
}
.stop-row {
  padding: 6px 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.stop-row.on {
  background: rgba(48, 232, 48, 0.18);
  border-color: rgba(48, 232, 48, 0.5);
  color: hsl(120, 80%, 55%);
}
.stop-row.none {
  grid-column: 1 / -1;
  text-align: center;
  color: rgba(255, 255, 255, 0.55);
}
</style>
