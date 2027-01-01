import { describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import router from '@/router'

describe('router', () => {
  it('resolves recent route', () => {
    expect(router.resolve('/recent').name).toBe('recent')
  })

  it('navigates to /settings with a hash URL', async () => {
    await router.push('/settings')
    expect(window.location.href).toContain('#/settings')
    expect(router.currentRoute.value.path).toBe('/settings')
  })

  it('resolves currentRoute on an initial hash load', async () => {
    window.location.hash = '#/settings'
    vi.resetModules()
    const { default: freshRouter } = await import('@/router')
    const app = createApp({ render: () => null })
    app.use(freshRouter)
    await freshRouter.isReady()
    expect(freshRouter.currentRoute.value.path).toBe('/settings')
    expect(window.location.href).toContain('#/settings')
  })
})
