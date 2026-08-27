<template>
  <!-- C6 — inclinometer, bottom-right (Ø220 / inner Ø130, same dimensions as
       the speed ring). Shows the incline the car is traveling at (pitch).
       A subtle colored ring mirrors |pitch| (green level → red steep).
       DESIGN.md §4.6 -->
  <div class="incline-ring">
    <div class="colored" :style="coloredStyle"></div>
    <div class="inner">
      <span class="inc-num">{{ pitchText }}</span>
      <span class="inc-unit">°</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue"
import { useStreams } from "@/services/events"
import { settings } from "../core/settings.js"

const OUTER = 165 // px — main circle diameter (75% of 220)
const INNER = 97.5 // px — inner readout circle diameter (75% of 130)

const pitchText = ref("0.0")
const pitchDeg = ref(0)

useStreams(["sensors"], streams => {
  const s = streams?.sensors
  if (!s || s.pitch == null) return
  // Vanilla SimplePitch formula: pitch is the sine of the pitch angle.
  pitchDeg.value = Math.asin(Number(s.pitch) || 0) * (180 / Math.PI)
  pitchText.value = (pitchDeg.value >= 0 ? "+" : "−") + Math.abs(pitchDeg.value).toFixed(1)
})

const coloredStyle = computed(() => {
  const k = Math.min(1, Math.abs(pitchDeg.value) / (settings.maxIncline || 30))
  // Colored disk starts just inside the inner circle (-1 px hides the sliver)
  // and grows to the edge at the user's max incline (default 30°).
  const r = (INNER + k * (OUTER - INNER)) / 2 - 1
  const hue = 120 * (1 - k)
  return {
    width: `${r * 2}px`,
    height: `${r * 2}px`,
    background: `hsl(${hue}, 80%, 55%)`,
  }
})
</script>

<style scoped>
.incline-ring {
  position: absolute;
  right: 24px; /* screen margin */
  bottom: 24px; /* screen margin */
  width: 165px;
  height: 165px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); /* subtle, very transparent outline */
  pointer-events: none;
}
.colored {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
}
.inner {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 97.5px;
  height: 97.5px;
  border-radius: 50%;
  background: #000; /* solid black — masks the colored disk center */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
}
.inc-num {
  font-size: 30px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 0.9;
  color: #fff;
}
.inc-unit {
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  margin-top: -2px;
  color: rgba(255, 255, 255, 0.6);
}
</style>
