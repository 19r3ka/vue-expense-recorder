import http from 'node:http'
import { Buffer } from 'node:buffer'
import { isAuthorized } from './auth.js'
import { ingestEvents } from './ingest.js'

const MAX_BODY_BYTES = 1024 * 1024

function sendJson(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(payload)
  })
  res.end(payload)
}

export function createSyncServer({ db, token, geocode = null, logger = console }) {
  if (!token) throw new Error('sync auth token is required')
  return http.createServer(async (req, res) => {
    const path = (req.url ?? '/').split('?')[0]
    res.on('finish', () => {
      if (logger && typeof logger.log === 'function') {
        logger.log(`${req.method} ${path} ${res.statusCode}`)
      }
    })

    if (req.method === 'GET' && path === '/healthz') {
      sendJson(res, 200, { status: 'ok', schema_version: 5 })
      return
    }

    if (req.method === 'GET' && (path === '/geocode/search' || path === '/geocode/reverse')) {
      if (!isAuthorized(req.headers.authorization, token)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      if (!geocode) {
        sendJson(res, 503, { error: 'geocoding unavailable' })
        return
      }
      const url = new URL(req.url ?? '/', 'http://localhost')
      try {
        if (path === '/geocode/search') {
          const results = await geocode.search(url.searchParams.get('q') ?? '')
          sendJson(res, 200, { results })
        } else {
          const lat = Number(url.searchParams.get('lat'))
          const lng = Number(url.searchParams.get('lon') ?? url.searchParams.get('lng'))
          const result = await geocode.reverse(lat, lng)
          sendJson(res, 200, result)
        }
      } catch (error) {
        const code = error && typeof error === 'object' ? error.code : undefined
        if (code === 'INVALID_COORDS' || code === 'INVALID_QUERY') {
          sendJson(res, 400, {
            error: code === 'INVALID_COORDS' ? 'invalid coordinates' : 'invalid query'
          })
        } else {
          sendJson(res, 502, { error: 'geocoding provider unavailable' })
        }
      }
      return
    }

    if (req.method === 'POST' && path === '/events') {
      if (!isAuthorized(req.headers.authorization, token)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      const chunks = []
      let size = 0
      let rejected = false
      req.on('data', (chunk) => {
        if (rejected) return
        size += chunk.length
        if (size > MAX_BODY_BYTES) {
          rejected = true
          sendJson(res, 413, { error: 'payload too large' })
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        if (rejected) return
        let parsed
        try {
          parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null')
        } catch {
          sendJson(res, 400, { error: 'malformed JSON' })
          return
        }
        const events = Array.isArray(parsed) ? parsed : parsed?.events
        if (!Array.isArray(events)) {
          sendJson(res, 400, { error: 'malformed payload: expected events array' })
          return
        }
        const results = ingestEvents(db, events)
        sendJson(res, 200, { results })
      })
      req.on('error', () => {
        if (!res.writableEnded) sendJson(res, 400, { error: 'request error' })
      })
      return
    }

    sendJson(res, 404, { error: 'not found' })
  })
}
