import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import process from 'node:process'

const SRC_DIR = join(process.cwd(), 'src')
const PROXY_CLIENT = join('composables', 'map', 'useGeocoding.ts')
const GEOCODING_HOST =
  /nominatim\.openstreetmap\.org|photon\.komoot|maps\.googleapis\.com|geocode\.maps\.co|api\.opencagedata\.com|api\.mapbox\.com|api\.locationiq\.com|geocode\.arcgis\.com|api\.geoapify\.com/i

function walk(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

describe('geocoding host guard', () => {
  it('keeps direct geocoding provider hosts out of src outside the proxy client', () => {
    const offenders: string[] = []
    for (const file of walk(SRC_DIR)) {
      const rel = relative(SRC_DIR, file)
      if (rel === PROXY_CLIENT) continue
      const content = readFileSync(file, 'utf8')
      if (GEOCODING_HOST.test(content)) offenders.push(rel)
    }
    expect(offenders).toEqual([])
  })

  it('allows tile.openstreetmap.org in map components', () => {
    const mapFiles = walk(join(SRC_DIR, 'components', 'map'))
    const content = mapFiles.map((f) => readFileSync(f, 'utf8')).join('\n')
    expect(content).toContain('tile.openstreetmap.org')
  })
})
