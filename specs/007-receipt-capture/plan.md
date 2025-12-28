# Implementation Plan - Receipt Capture & OCR

## Technical Context

**Language/Framework**: TypeScript 5.4, Vue 3.4
**State Management**: Pinia (Store)
**Persistence**: Dexie.js (IndexedDB) with `Drafts` table
**Compression**: `browser-image-compression` (max 1280px, WebP 0.7)
**OCR**: Tesseract.js v6.0 (WASM/Web Worker)
**Styling**: Tailwind CSS
**Icons**: Lucide Vue Next

**Key Dependencies**:

- `dexie` (Existing)
- `pinia` (Existing)
- `browser-image-compression` (New)
- `tesseract.js` (New)
- `vue-toastification` or similar (Need to check existing)

**Architecture**:

- **Offline-First**: Images stored as Blobs in Dexie.
- **Worker-Based OCR**: Tesseract runs in a web worker to avoid blocking the main thread.
- **Strict Typing**: All OCR results and image metadata typed via Zod schemas.

## Constitution Check

| Principle             | Status | Notes                                                                         |
| --------------------- | ------ | ----------------------------------------------------------------------------- |
| **I. Narrow Typing**  | ✅     | Zod schemas for ReceiptImage and OCR results.                                 |
| **II. Schema-Driven** | ✅     | Extensions to Expense schema and new ReceiptImage schema.                     |
| **III. Specs-Driven** | ✅     | Directly mapping user stories to implementation tasks.                        |
| **IV. Consistency**   | ✅     | Following existing project structure and linting rules.                       |
| **VII. Lean Deps**    | ✅     | Using specialized libs (Tesseract, compression) where complexity warrants it. |

## Gates

- [x] **Research Complete**: `research.md` exists and resolves all unknowns.
- [x] **Design Complete**: `data-model.md` and contracts defined.
- [x] **Context Updated**: Agent context updated with new stack details.

## Phase 0: Research & Validation

### Goal

Validate library choices and define exact storage/OCR strategies.

### Tasks

- [ ] Research Tesseract.js WASM integration in Vite/Vue setup.
- [ ] Evaluate `browser-image-compression` performance and bundle impact.
- [ ] Define strategy for pre-loading/caching Tesseract language data for offline use.
- [ ] Confirm existing Toast notification system in codebase or select one.

## Phase 1: Design & Specification

### Goal

Define data structures, schemas, and component architecture.

### Tasks

- [ ] Create `data-model.md`: Define `ReceiptImage` entity and `Drafts` table.
- [ ] Define Zod schemas for Image Metadata and OCR Results.
- [ ] Design Component Hierarchy:
  - `CameraCapture.vue`
  - `ImagePreviewModal.vue`
  - `OCRStatusIndicator.vue`
- [ ] Update `data-model.md` with "Cascade Delete" logic details.

## Phase 2: Core Implementation (Part A - Storage & Capture)

### Goal

Enable image capture, compression, and local storage.

### Tasks

- [ ] Install `browser-image-compression`.
- [ ] Update `db/dexie.ts` to include `receipts` and `drafts` tables.
- [ ] Implement `useImageCompression` composable.
- [ ] Create `CameraCapture` component (File input + Camera trigger).
- [ ] Implement "Quick Capture" flow (Save to Drafts).

## Phase 3: Core Implementation (Part B - OCR & Linking)

### Goal

Implement OCR processing and linking to expenses.

### Tasks

- [ ] Install `tesseract.js`.
- [ ] Implement `useOCR` composable with Web Worker support.
- [ ] Create `OCRStatusIndicator` component.
- [ ] Update `ExpenseFormNew.vue` to handle attachment and OCR pre-fill.
- [ ] Implement "Cascade Delete" logic in `expenses` store actions.

## Phase 4: Integration & Polish

### Goal

Finalize UI/UX and ensure offline robustness.

### Tasks

- [ ] Implement `ImagePreviewModal` with zoom support.
- [ ] Add toast notifications for OCR completion/conflicts.
- [ ] Verify offline behavior (caching Tesseract worker/lang data).
- [ ] Add unit tests for OCR parsing logic (mocking Tesseract).
- [ ] Perform bundle size audit.
