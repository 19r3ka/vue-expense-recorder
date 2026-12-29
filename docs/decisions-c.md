# Path C decisions and assumptions

## Defaults used (MAP §10)

| ID  | Value                                                                       | Status             |
| --- | --------------------------------------------------------------------------- | ------------------ |
| P1  | Pi HTTPS name: `tailscale serve` on MagicDNS name `pidev.tail321bb0.ts.net` | Default used in C0 |
| P2  | Pi runtime: Node 24                                                         | Default            |
| P3  | Encryption password held offline by owner; Pi gets derived rclone config    | Default            |
| P4  | Pi SQLite: built-in `node:sqlite`; `better-sqlite3` fallback only           | Default            |
| P5  | Design review mandatory at C2.3                                             | Locked             |
| P6  | Conflict rule: phone wins, loser archived                                   | Locked             |
| P7  | Dexie upgrade count: exactly one v4→v5 in C3                                | Locked             |
| P8  | Fallback topology: PWA served from Pi over tailnet if Pages cannot reach Pi | Locked             |

## C1 dependency decisions

- `@types/node` upgraded to `^20.19.0` to satisfy Vite 8 peer range while staying on the Node 20 CI line.
- `vue-eslint-parser` added as explicit devDependency because `eslint-plugin-vue` needs it for Gate A pre-commit linting after the C1 dependency refresh.
- TypeScript upgraded to `5.9.3` (latest 5.x stable) because `@vitejs/plugin-vue` 6 typings and `vue-tsc` 3 require newer TS syntax/API than 5.4.

## C3 test dependency

- `fake-indexeddb` added as a devDependency for Dexie v5 migration tests (`tests/unit/db/v5.spec.ts`, `tests/unit/sync/events.spec.ts`); runtime PWA bundle is unaffected.
