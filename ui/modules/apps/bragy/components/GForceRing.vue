<template>
  <!-- C3 — g-force ring, right of the speed ring (Ø110 / inner Ø65). The
       colored disk grows with |g| (0 → 1 g reaches the edge), green on
       acceleration, red on deceleration. DESIGN.md §4.3 -->
  <div class="gforce-ring">
    <div class="colored" :style="coloredStyle"></div>
    <div class="inner">
      <span class="g-num">{{ gText }}</span>
      <span class="g-unit">g</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue"
import { useStreams } from "@/services/events"
import { settings } from "../core/settings.js"

const OUTER = 82.5 // px — main circle diameter (75% of 110)
const INNER = 48.75 // px — inner readout circle diameter (75% of 65)
const G = 9.81

const gText = ref("0.0")
const gValue = ref(0)
let lastSpeed = null
let lastT = null

// Longitudinal g from the AIRSPEED DERIVATIVE — the direction is unambiguous:
// rising speed = acceleration (green), falling speed = deceleration (red).
// The sensor gy2 sign kept reading red on accel, so it isn't used. Light EMA.
useStreams(["electrics"], streams => {
  const e = streams?.electrics
  if (!e) return
  const speed = Number(e.airspeed) || 0
  const now = performance.now()
  let g = 0
  if (lastSpeed != null && lastT != null && now > lastT) {
    const dt = (now - lastT) / 1000
    if (dt > 0.01 && dt < 0.5) {
      g = ((speed - lastSpeed) / dt) / G
    }
  }
  lastSpeed = speed
  lastT = now
  gValue.value = gValue.value * 0.6 + g * 0.4
  gText.value = Math.abs(gValue.value).toFixed(1)
})

const coloredStyle = computed(() => {
  const k = Math.min(1, Math.abs(gValue.value) / (settings.maxG || 2))
  // Colored disk starts just inside the inner circle (-1 px hides the sliver)
  // and grows to the edge at the user's max g (default 2).
  const r = (INNER + k * (OUTER - INNER)) / 2 - 1
  let color = "rgba(255,255,255,0.15)"
  if (gValue.value > 0.05) color = "hsl(120, 80%, 55%)" // accelerating → the SAME unified green as speed/incline
  else if (gValue.value < -0.05) color = "#ff3b30" // decelerating → red
  return {
    width: `${r * 2}px`,
    height: `${r * 2}px`,
    background: color,
  }
})
</script>

<style scoped>
.gforce-ring {
  position: absolute;
  left: 201px; /* 24 + 165 (speed) + 12 gap */
  bottom: 24px; /* flush with the speed ring at the very bottom */
  width: 82.5px;
  height: 82.5px;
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
  width: 48.75px;
  height: 48.75px;
  border-radius: 50%;
  background: #000; /* solid black — masks the colored disk center */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
}
.g-num {
  font-size: 22.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 0.9;
  color: #fff;
}
.g-unit {
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  margin-top: -2px;
  color: rgba(255, 255, 255, 0.6);
}
</style>
