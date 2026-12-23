# Dev logging (Pi + phone browser)

Dev-only capture of Vite server output and phone browser logs into gitignored files the agent can read.

## Files

- `logs/dev.log` — Vite dev server stdout/stderr (systemd append).
- `logs/client.log` — browser NDJSON entries (`log`, `warn`, `error`, `uncaught`, `rejection`, `startup`).

Both `logs/` and `*.log` are already ignored by `.gitignore`.

## Persistent dev server (owner install, systemd user service)

Repo unit: `deploy/expense-tracker-dev.service`

```bash
mkdir -p /srv/agent/projects/vue-expense-recorder/logs
mkdir -p /srv/agent/.config/systemd/user
cp /srv/agent/projects/vue-expense-recorder/deploy/expense-tracker-dev.service /srv/agent/.config/systemd/user/expense-tracker-dev.service
XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user daemon-reload
XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user enable --now expense-tracker-dev.service
```

`Linger=yes` is already set for `agent`, so the user service survives logout/reboot. Adjust the Node bin path in the unit if the fnm Node version changes.

Dev server port is pinned to `4173` (`strictPort: true`) to match the owner's localhost port forwarding.

Phone URL: `http://localhost:4173/vue-expense-recorder/` through port forwarding, or `http://192.168.1.80:4173/vue-expense-recorder/` (LAN) / `http://100.87.194.111:4173/vue-expense-recorder/` (Tailscale).

## Agent commands

```bash
tail -n 200 logs/dev.log
tail -n 200 logs/client.log
grep -iE 'error|uncaught|rejection' logs/client.log
```

## Behaviour

- `src/utils/devClientLog.ts` is a no-op outside `import.meta.env.DEV`; it wraps console methods, listens for `error`/`unhandledrejection`, and emits a `startup` entry on page load.
- `/__client-log` is a Vite dev-server-only middleware (`apply: 'serve'`), POST-only, max 16 KB body, 1000-char line truncation, async serialized append.
- `server.watch.ignored` excludes `**/logs/**` so log writes do not trigger HMR reload loops.
- `sendBeacon` payloads are small; large objects are truncated. Tesseract worker internals are not captured unless explicitly logged. A camera-induced Android reload appears as a gap/new `startup` entry in `client.log`.

## Rotation

Logs grow during long sessions; rotate/truncate manually when either file exceeds ~10 MB:

```bash
: > /srv/agent/projects/vue-expense-recorder/logs/client.log
: > /srv/agent/projects/vue-expense-recorder/logs/dev.log
```

## Stop / restart

```bash
XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart expense-tracker-dev.service
XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user stop expense-tracker-dev.service
```
