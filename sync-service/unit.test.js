import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const unitPath = join(dirname(fileURLToPath(import.meta.url)), 'expense-tracker-sync.service')

describe('sync-service systemd unit', () => {
  it('uses an absolute systemd %h node path instead of /usr/bin/env', () => {
    const text = readFileSync(unitPath, 'utf8')
    const execLines = text
      .split(/\r?\n/)
      .filter((line) => line.startsWith('ExecStart='))
      .map((line) => line.slice('ExecStart='.length))

    expect(execLines).toHaveLength(1)
    const execStart = execLines[0]
    expect(execStart).not.toContain('/usr/bin/env')
    expect(execStart.startsWith('/') || execStart.startsWith('%h/')).toBe(true)
    expect(execStart.startsWith('%h/.local/share/fnm/aliases/default/bin/node ')).toBe(true)
  })
})
