<template>
  <!-- C2 — speed indicator, bottom-left (Ø220 / inner Ø130). The colored disk
       grows with speed (0 → 60 mph reaches the outer edge) and shifts
       green → red. DESIGN.md §4.2 -->
  <div class="speed-ring">
    <div class="colored" :style="coloredStyle"></div>
    <div class="inner">
      <span class="speed-num">{{ speedText }}</span>
      <span class="speed-unit">{{ speedUnit }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue"
import { useStreams } from "@/services/events"
import { settings } from "../core/settings.js"
import { fmtSpeed } from "../core/units.js"

const OUTER = 165 // px — main circle diameter (75% of 220)
const INNER = 97.5 // px — inner readout circle diameter (75% of 130)

const speedText = ref("0")
const speedUnit = ref("km/h")
const speedMps = ref(0)

useStreams(["electrics"], streams => {
  const e = streams?.electrics
  if (!e) return
  // AIRSPEED (true vehicle speed; wheelspeed over-reads on wheelspin)
  const mps = Number(e.airspeed) || 0
  speedMps.value = mps
  const s = fmtSpeed(mps, settings.unitsMode, 0)
  speedText.value = s.text
  speedUnit.value = s.unit
})

const k = computed(() => {
  const kmh = speedMps.value * 3.6
  return Math.min(1, Math.max(0, kmh / (settings.maxSpeed || 100)))
})
const coloredStyle = computed(() => {
  // Colored disk starts just inside the inner circle (-1 px hides any sliver
  // at rest) and grows to the outer edge at the user's max speed (default 100).
  const r = (INNER + k.value * (OUTER - INNER)) / 2 - 1
  const hue = 120 * (1 - k.value) // green (120°) → red (0°)
  return {
    width: `${r * 2}px`,
    height: `${r * 2}px`,
    background: `hsl(${hue}, 80%, 55%)`,
  }
})
</script>

<style scoped>
.speed-ring {
  position: absolute;
  left: 24px; /* screen margin */
  bottom: 24px; /* screen margin */
  width: 165px;
  height: 165px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); /* subtle, very transparent outline */
  pointer-events: none;
}
/* colored disk behind the inner circle — only visible as an annulus */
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
.speed-num {
  font-size: 33px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 0.9;
  color: #fff;
}
.speed-unit {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1;
  margin-top: -2px;
  color: #fff;
  opacity: 0.85;
}
</style>
