import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import i18n from './plugins/i18n'
import pinia from './plugins/pinia'
import router from './router'
import { installDevClientLog } from './utils/devClientLog'
import { maybeSeedFromDevUrl } from './utils/devSeed'

installDevClientLog()

const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(i18n)
app.mount('#app')

if (import.meta.env.DEV) {
  void maybeSeedFromDevUrl()
}
