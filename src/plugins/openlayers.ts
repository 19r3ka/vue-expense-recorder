import 'vue3-openlayers/styles.css'
import Openlayers from 'vue3-openlayers'
import type { App } from 'vue'

// Custom plugin wrapper to avoid duplicate provide issues
const OpenlayersPlugin = {
  ...Openlayers,
  install(app: App, options?: Record<string, unknown>) {
    // Check if already installed to avoid duplicate provide
    // @ts-ignore - custom internal marker
    if (app.config.globalProperties.$_openlayers_installed) {
      return
    }
    // @ts-ignore
    app.config.globalProperties.$_openlayers_installed = true

    // Call the original install with options
    if (Openlayers.install && typeof Openlayers.install === 'function') {
      Openlayers.install(app, options)
    }
  }
}

export default OpenlayersPlugin
