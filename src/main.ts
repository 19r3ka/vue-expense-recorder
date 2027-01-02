import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import i18n from './plugins/i18n'
import pinia from './plugins/pinia'
import router from './router'
import { db } from './db/dexie'
import { startSync } from './sync/scheduler'
import { installDevClientLog } from './utils/devClientLog'
import { maybeSeedFromDevUrl } from './utils/devSeed'

installDevClientLog()

// Share one Leaflet instance with vue-leaflet and plugins (markercluster).
if (typeof window !== 'undefined') {
  ;(window as unknown as { L?: typeof L }).L = L
}

const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(i18n)
app.mount('#app')

const syncApiBase = (import.meta.env.VITE_API_BASE || 'https://pidev.tail321bb0.ts.net').replace(
  /\/$/,
  ''
)

db.open()
  .then(() => {
    startSync({ apiBase: syncApiBase })
  })
  .catch((error) => {
    console.error('database open failed', error)
  })

if (import.meta.env.DEV) {
  void maybeSeedFromDevUrl()
}
