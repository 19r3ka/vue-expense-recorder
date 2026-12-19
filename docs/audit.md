# Audit record — 2026-12-19

Source: `npm audit --omit=dev --json` on `main` after T0.2 removed `firebase` and `vuefire`. The original pidev `audit.json` was not present in the repo or workspace; this is the production-scope re-audit recorded in `docs/audit/2026-12-19-audit.json`.

Summary: 14 findings remain (5 moderate, 9 high, 0 critical). T0.2 removed the 15 findings reachable only through `firebase`/`vuefire`. No `npm audit fix` was run in this task.

## Findings in `docs/audit/2026-12-19-audit.json`

| Finding                     | Severity | Status                             |
| --------------------------- | -------- | ---------------------------------- |
| `@intlify/core-base`        | moderate | fixed by T0.14b                    |
| `@intlify/message-compiler` | moderate | fixed by T0.14b                    |
| `@intlify/shared`           | moderate | fixed by T0.14b                    |
| `@vue/server-renderer`      | high     | fixed by T0.14                     |
| `baseline-browser-mapping`  | moderate | fixed by T0.15                     |
| `browserslist`              | high     | fixed by T0.15                     |
| `defu`                      | high     | fixed by T0.15                     |
| `nanoid`                    | high     | fixed by T0.15                     |
| `postcss`                   | high     | fixed by T0.15                     |
| `source-map-js`             | high     | fixed by T0.15                     |
| `uuid`                      | moderate | fixed by T0.14 (remove dependency) |
| `vue`                       | high     | fixed by T0.14                     |
| `vue-i18n`                  | high     | fixed by T0.14b                    |
| `zod`                       | high     | fixed by T0.14                     |

## Findings removed by T0.2

These 15 findings were reachable only through `firebase` and `vuefire`, which T0.2 removed from `package.json` and `package-lock.json` in PR #4.

| Finding group      | Status          |
| ------------------ | --------------- |
| `firebase`         | removed by T0.2 |
| `@firebase/*`      | removed by T0.2 |
| `@grpc/grpc-js`    | removed by T0.2 |
| `protobufjs`       | removed by T0.2 |
| `undici`           | removed by T0.2 |
| `@fastify/busboy`  | removed by T0.2 |
| `websocket-driver` | removed by T0.2 |
