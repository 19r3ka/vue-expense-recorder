import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import i18n from './plugins/i18n'
import Openlayers from './plugins/openlayers'
import pinia from './plugins/pinia'

createApp(App).use(i18n).use(Openlayers).use(pinia).mount('#app')
