<template>
  <div class="bragy-root">
    <DriverCard v-if="settings.visible.driver" />
    <MainTimer v-if="settings.visible.timer" />
    <SpeedRing v-if="settings.visible.speed" />
    <GForceRing v-if="settings.visible.gforce" />
    <InclineRing v-if="settings.visible.incline" />
  </div>
</template>

<script setup>
// bragy — app shell. The 5 components are independent: each subscribes to the
// game streams it needs, so the user can show only the ones they want
// (toggled in the settings menu, persisted in localStorage).
import { useBridge } from "@/bridge"
import { loadSettings, settings } from "./core/settings.js"
import { setGameUnits } from "./core/units.js"
import MainTimer from "./components/MainTimer.vue"
import SpeedRing from "./components/SpeedRing.vue"
import GForceRing from "./components/GForceRing.vue"
import DriverCard from "./components/DriverCard.vue"
import InclineRing from "./components/InclineRing.vue"

const { units } = useBridge()
loadSettings()
// Let "Game" units mode follow the game's unit system (val, funcName) => {val, unit}
setGameUnits((val, func) => units[func](val))
</script>

<style scoped>
/* Full 1920×1080 overlay, click-through except interactive children
   (logo, timer box, settings popover). See DESIGN.md §2. */
.bragy-root {
  position: fixed;
  left: 0;
  top: 0;
  width: 1920px;
  height: 1080px;
  /* No root transform — each component is individually sized at 75% of the
     design grid (see DESIGN.md §2) so the layout fills the screen without
     leaving empty bands at the right/bottom. */
  pointer-events: none;
  font-family: "Overpass", "Segoe UI", system-ui, -apple-system, sans-serif;
  color: #fff;
}
</style>
