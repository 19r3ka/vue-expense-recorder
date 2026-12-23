type ClientLogPayload = { t: number; level: string; msg: string }

const MAX_MSG_CHARS = 1000
const MAX_SENDS_PER_SECOND = 20

function formatValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (value instanceof Error) {
    return `${value.name}: ${value.message}${value.stack ? `\n${value.stack}` : ''}`
  }
  try {
    const json = JSON.stringify(value)
    return json === undefined ? String(value) : json
  } catch {
    return String(value)
  }
}

function truncate(text: string): string {
  return text.length > MAX_MSG_CHARS ? `${text.slice(0, MAX_MSG_CHARS)}…` : text
}

export function installDevClientLog(): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return

  // Avoid an old production/preview service worker serving a cached shell on the dev origin.
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((registration) => registration.unregister()))
      )
      .catch(() => {})
  }

  const originals = {
    log: console.log.bind(console),
    warn: console.warn.bind(console),
    error: console.error.bind(console)
  }
  let windowStart = Date.now()
  let sent = 0

  const send = (level: string, args: unknown[]) => {
    const now = Date.now()
    if (now - windowStart >= 1000) {
      windowStart = now
      sent = 0
    }
    if (sent >= MAX_SENDS_PER_SECOND) return
    sent += 1

    const payload: ClientLogPayload = {
      t: now,
      level,
      msg: truncate(args.map(formatValue).join(' '))
    }
    const body = `${JSON.stringify(payload)}\n`

    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: 'application/json' })
        if (navigator.sendBeacon('/__client-log', blob)) return
      }
      void fetch('/__client-log', {
        method: 'POST',
        body,
        keepalive: true,
        headers: { 'Content-Type': 'application/json' }
      }).catch(() => {
        // Never recurse into logging when the dev log transport fails.
      })
    } catch {
      // Never let logging break the app.
    }
  }

  send('startup', ['app-start'])

  console.log = (...args: unknown[]) => {
    send('log', args)
    originals.log(...args)
  }
  console.warn = (...args: unknown[]) => {
    send('warn', args)
    originals.warn(...args)
  }
  console.error = (...args: unknown[]) => {
    send('error', args)
    originals.error(...args)
  }

  window.addEventListener('error', (event) => {
    send('uncaught', [event.message, event.filename, event.lineno])
  })
  window.addEventListener('unhandledrejection', (event) => {
    send('rejection', [event.reason])
  })
}
