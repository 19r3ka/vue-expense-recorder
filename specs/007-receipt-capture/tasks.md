# Tasks: Receipt Capture & OCR

**Feature**: `007-receipt-capture`
**Status**: Pending

## Phase 1: Setup

**Goal**: Initialize dependencies and project structure.

- [x] T001 Install `browser-image-compression` and `tesseract.js` dependencies (run `npm install browser-image-compression tesseract.js @types/browser-image-compression`)
- [x] T002 Configure strict type definitions for Tesseract and Image Compression in `src/types/deps.d.ts` (if types are missing)
- [x] T003 Download Tesseract worker (`worker.min.js`) and language data (`eng.traineddata.gz`) to `public/tesseract/` for offline support

## Phase 2: Foundational

**Goal**: Database schema updates and core utilities.

- [x] T004 Update `src/schemas/expense.schema.ts` to include `receiptImageId` (optional UUID)
- [x] T005 Create `src/schemas/receipt.schema.ts` with `ReceiptImageMetadataSchema` and `OCRResultSchema` (as defined in plan)
- [x] T006 Update `src/db/dexie.ts` to add `receipts` (store Blobs) and `drafts` tables
- [x] T007 Implement `src/composables/useImageCompression.ts` (resize to max 1280px, webp, 0.7 quality)
- [x] T008 [P] Implement `src/composables/useOCR.ts` (Tesseract worker wrapper with status tracking)
- [x] T009 [P] Create `src/components/ui/OCRStatusIndicator.vue` (visual feedback for 'Scanning', 'Ready')

## Phase 3: User Story 1 - Capture & Link (P1)

**Goal**: Capture image, compress, store, and link to expense.

- [x] T010 [US1] Create `src/components/ui/CameraCapture.vue` (file input + camera trigger button)
- [x] T011 [US1] Update `src/stores/expenses.ts` to handle `receiptImageId` and add `uploadReceipt` action (saves to Dexie `receipts`)
- [x] T012 [US1] Update `src/components/ExpenseFormNew.vue` to integrate `CameraCapture` and display preview thumbnail
- [x] T013 [US1] Implement form logic to link uploaded image ID to expense record on save

## Phase 4: User Story 2 - View & Manage Attachments (P1)

**Goal**: View full-screen image and delete attachment.

- [x] T014 [US2] Create `src/components/ui/ImagePreviewModal.vue` with simple zoom/pan support
- [x] T015 [US2] Update `src/components/ExpensesListItem.vue` (and Ledger view) to show "paperclip" icon if attachment exists
- [x] T016 [US2] Implement "Delete Attachment" logic in `ImagePreviewModal` (removes from `receipts` table and clears FK)
- [x] T017 [US2] Implement "Cascade Delete" in `src/stores/expenses.ts` `deleteExpense` action (must remove associated receipt image)

## Phase 5: User Story 3 - Retroactive Attach (P2)

**Goal**: Add receipts to existing expenses.

- [x] T018 [US3] Update "Edit Expense" sheet/drawer to include `CameraCapture` component
- [x] T019 [US3] Ensure `useImageCompression` and `uploadReceipt` reuse works for existing records

## Phase 6: User Story 4 - Quick Capture (Drafts) (P3)

**Goal**: Fast capture to a "Drafts" queue.

- [x] T020 [US4] Create `src/stores/drafts.ts` (Pinia store for `drafts` table)
- [x] T021 [US4] Add "Quick Capture" button to Dashboard (Action Bar)
- [x] T022 [US4] Implement "Save to Drafts" flow (capture → compress → save to `drafts` + `receipts`)
- [x] T023 [US4] Create `src/components/dashboard/DraftsQueue.vue` widget to list pending receipts
- [x] T024 [US4] Implement "Convert Draft to Expense" flow (opens Expense Form pre-filled with image)

## Phase 7: User Story 5 - OCR Parsing (P4)

**Goal**: Auto-extract amount/date/merchant.

- [x] T025 [US5] Update `useOCR` to parse Tesseract output (regex/heuristics for Total, Date, Merchant)
- [x] T026 [US5] Connect OCR trigger to `CameraCapture` (run in background on file select)
- [x] T027 [US5] Implement "Conflict Resolution" toast/banner in `ExpenseFormNew.vue` (if OCR differs from manual input or pre-fills empty fields)
- [x] T028 [US5] [P] Unit test OCR parsing logic with sample receipt text blocks in `tests/unit/composables/useOCR.spec.ts`

## Phase 8: Polish

**Goal**: UX refinements and final verification.

- [x] T029 Add loading states/spinners to `CameraCapture` during compression
- [x] T030 Verify offline behavior (disconnect network, test OCR and storage)
- [x] T031 Perform bundle size check (ensure Tesseract core isn't in main bundle if possible)

## Dependencies

1. Setup (Phase 1)
2. Foundational (Phase 2)
3. US1 (Phase 3)
4. US2 (Phase 4) -> Depends on US1 (storage/linking)
5. US3 (Phase 5) -> Depends on US1 & US2 components
6. US4 (Phase 6) -> Independent, but reuses components from US1
7. US5 (Phase 7) -> Enhances US1/US3/US4 (can be done anytime after Phase 2, but integrated last)

## Implementation Strategy

- **MVP**: Phases 1, 2, 3, 4 (Capture, Link, View, Delete)
- **Enhanced**: Phase 5, 7 (Retroactive, OCR)
- **Complete**: Phase 6 (Drafts workflow)
