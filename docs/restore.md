# Path C restore runbook

The live Pi replica database at `/srv/agent/state/path-c/sync.sqlite` is never overwritten by this runbook.

1. Download an encrypted snapshot from the configured remote into a temporary directory:
   ```sh
   mkdir -p /tmp/restore-drill
   rclone copy gdrive-crypt:latest.sqlite /tmp/restore-drill/
   ```
2. Restore to a fresh temporary directory with the built-in online backup API:
   ```sh
   node /srv/agent/projects/vue-expense-recorder/sync-service/restore.js \
     --snapshot /tmp/restore-drill/latest.sqlite
   ```
3. Record the returned `restoreDir`, `databasePath`, `integrity` (`must be "ok"`), and counts (`devices`, `events`, `entity_versions`, `conflicts`, `tombstones`).
4. Compare those counts with the source snapshot counts printed by `snapshot.js` during upload. Upload success alone is not a restore pass; C7.4 is complete only when the owner records `integrity_check = ok` and matching counts in the PR.
5. Verify the live file was untouched (its path was never passed to restore):
   ```sh
   ls -l /srv/agent/state/path-c/sync.sqlite
   ```
