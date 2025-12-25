import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import i18n from './plugins/i18n'
import Openlayers from './plugins/openlayers'
import pinia from './plugins/pinia'
import router from './router'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(i18n)
app.use(Openlayers)
app.mount('#app')
