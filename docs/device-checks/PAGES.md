# Pages device check (PAGES)

Production URL: https://19r3ka.github.io/vue-expense-recorder/

a. Open the URL in a fresh browser profile (not the one used on the Pi).

- Expected: app loads, no console errors about missing assets.
  b. Install the app to the home screen.
- Expected: the app opens standalone at the same URL.
  c. Log one expense.
- Expected: saved and visible after closing and reopening.
  d. Allow location, capture a receipt, and confirm OCR text appears.
- Expected: OCR text appears.
  e. Turn on airplane mode, reload, and log one expense.
- Expected: loads offline and saves.

Record pass/fail, device, and OS in the PR.
