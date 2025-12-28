# Quickstart: Receipt Capture

## Prerequisites

- Feature branch `007-receipt-capture` checked out.
- `npm install` run to fetch `tesseract.js` and `browser-image-compression`.
- Dev server running: `npm run dev`.

## Verification Steps

### 1. New Expense Capture

1. Navigate to "New Expense" (FAB button).
2. Click the new "Camera" icon near the top.
3. Select an image file (simulating camera on desktop).
4. **Observe**:
   - A "Processing..." toast should appear (OCR starting).
   - The image preview appears in the form.
5. Wait ~3-5 seconds.
6. **Observe**:
   - If OCR finds a valid amount, the "Amount" field highlights and pre-fills.
   - A toast confirms "Amount detected: $XX.XX".
7. Save the expense.
8. Verify in Ledger: The new entry has a paperclip icon.

### 2. View Attachment

1. Tap the paperclip icon on the Ledger entry.
2. **Observe**: Full-screen modal with the receipt image.
3. Pinch/scroll to zoom (if on mobile) or use scroll wheel.
4. Close modal.

### 3. Quick Capture (Drafts)

1. Go to Dashboard.
2. Click "Quick Scan" button (Top Action Bar).
3. Select an image.
4. **Observe**:
   - Image saves to "Drafts" queue (new Dashboard widget/tab).
   - "Scanning..." status indicator on the item.
5. Once "Ready", click the draft.
6. **Observe**:
   - Navigates to New Expense form.
   - Image attached, fields pre-filled from OCR.

### 4. Offline Check

1. Disconnect network.
2. Repeat step 1 (New Expense Capture).
3. **Observe**:
   - OCR still works (using cached worker/lang data).
   - Image saves successfully to local DB.
