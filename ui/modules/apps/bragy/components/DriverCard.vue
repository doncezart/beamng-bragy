<template>
  <!-- C4 — driver card, top-left (490×120 pill, radius 100). Username on top,
       vehicle name below, both centered in the remaining ~370 px; circular
       avatar on the right (Ø112). DESIGN.md §4.4 -->
  <div class="driver-card">
    <div class="text-block">
      <span class="username">{{ displayName }}</span>
      <span class="car-name">{{ vehicleName }}</span>
    </div>
    <div class="avatar">
      <img v-if="avatarUrl" :src="avatarUrl" alt="" @error="avatarUrl = ''" />
      <span v-else class="avatar-initial">{{ initial }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useBridge } from "@/bridge"
import { useEvents } from "@/services/events"
import { getURL } from "@/utils"
import { settings } from "../core/settings.js"

const { lua, api } = useBridge()
const events = useEvents()

const username = ref("") // auto-detected (player name)
const vehicleName = ref("")
const avatarUrl = ref("")

// A custom name set in the settings menu wins over the auto-detected one.
const displayName = computed(
  () => (settings.username && settings.username.trim() ? settings.username : username.value) || "DRIVER"
)
const initial = computed(() => (displayName.value ? displayName.value.trim().charAt(0).toUpperCase() : "D"))

async function playerName() {
  try {
    if (api && typeof api.getPlayerName === "function") {
      const p = await api.getPlayerName()
      if (p) return p
    }
    if (window.bngApi && typeof window.bngApi.getPlayerName === "function") {
      const p = await window.bngApi.getPlayerName()
      if (p) return p
    }
  } catch (e) {
    /* bridge not ready */
  }
  return ""
}

async function refreshVehicle() {
  try {
    const mod = lua && lua.core_vehicles
    if (!mod || typeof mod.getCurrentVehicleDetails !== "function") return
    const v = await mod.getCurrentVehicleDetails()
    if (!v) return
    const brand = (v.model && v.model.Brand) || ""
    const model = (v.model && v.model.Name) || ""
    const config = (v.configs && (v.configs.Configuration || v.configs.Name)) || ""
    // BRAND MODEL CONFIG — skip the model only when the config name already
    // begins with it, to avoid "ETK 800 Series 800 Series Sport" duplication.
    const includeModel = model && !config.toLowerCase().startsWith(model.toLowerCase())
    vehicleName.value = [brand, includeModel ? model : "", config].filter(Boolean).join(" ") || model || "Vehicle"
    avatarUrl.value = await resolveConfigImage(v)
  } catch (e) {
    /* vehicle details unavailable yet */
  }
}

// The avatar is the thumbnail of the SPECIFIC config in use. The current config
// object comes straight from getCurrentVehicleDetails().configs — it IS the
// model.configs[config_key] entry (core/vehicles.lua) and already carries `key`,
// `model_key` and the game-computed `preview` path. One gotcha: newer BeamNG
// names config thumbnails "<config><W><H>.jpg" (e.g. awddragbuild800100.jpg) —
// the game's _imageExistsDefault only matches the plain "<config>.jpg", so
// `preview` is often the generic appDefault placeholder. We therefore list the
// vehicle folder via core_jobsystem.findFilesAsync and pick the file whose
// basename starts with the config key.
async function resolveConfigImage(v) {
  try {
    const cfg = v && v.configs
    const configKey = cfg && (cfg.key || cfg.Key)
    const modelKey = cfg && (cfg.model_key || cfg.model || (v.current && v.current.key) || (v && v.key))
    // 1) The game's own preview — correct for stock configs and older custom
    //    configs. Skip the generic appDefault placeholder.
    if (cfg && cfg.preview && !String(cfg.preview).includes("appDefault")) {
      return getURL(cfg.preview)
    }
    // 2) Locate the real thumbnail file in the vehicle folder (handles the
    //    "<config><W><H>.jpg" naming newer BeamNG writes for custom configs).
    if (configKey && modelKey) {
      const js = lua && lua.core_jobsystem
      if (js && typeof js.findFilesAsync === "function") {
        const files = await js.findFilesAsync(`/vehicles/${modelKey}/`, "*.jpg\t*.png")
        if (Array.isArray(files)) {
          const esc = configKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          const re = new RegExp(`^${esc}\\d*\\.(jpg|png)$`, "i")
          const hit = files.find(f => {
            const base = String(f).split("/").pop()
            return re.test(base)
          })
          if (hit) return getURL(hit)
        }
      }
      // Last resort: the plain-name file (stock configs, older custom configs).
      return getURL(`/vehicles/${modelKey}/${configKey}.jpg`)
    }
    return ""
  } catch (e) {
    return ""
  }
}

async function refreshAll() {
  username.value = (await playerName()) || username.value
  refreshVehicle()
}

onMounted(() => {
  refreshAll()
  events.on("VehicleChange", refreshVehicle)
  events.on("VehicleConfigChange", refreshVehicle)
  events.on("VehicleFocusChanged", data => {
    if (data && (data.mode === true || data.mode === 1)) refreshVehicle()
  })
})

onUnmounted(() => {
  events.off("VehicleChange", refreshVehicle)
  events.off("VehicleConfigChange", refreshVehicle)
  events.off("VehicleFocusChanged", refreshVehicle)
})
</script>

<style scoped>
.driver-card {
  position: absolute;
  left: 24px; /* screen margin */
  top: 24px; /* screen margin */
  width: 367.5px;
  height: 90px;
  border-radius: 75px; /* pill */
  background: rgba(0, 0, 0, 0.5);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); /* subtle, very transparent outline */
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  box-sizing: border-box;
  pointer-events: none;
}
.text-block {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  padding-left: 12px;
}
.username {
  font-size: 16.5px;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.car-name {
  font-size: 13.5px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.avatar {
  flex: 0 0 auto;
  width: 84px; /* slightly smaller than the 90 px container */
  height: 84px;
  margin: 3px; /* uniform 3 px inset on all sides — fixes lopsided spacing */
  border-radius: 50%;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.avatar-initial {
  font-size: 33px;
  font-weight: 800;
  color: #fff;
}
</style>
