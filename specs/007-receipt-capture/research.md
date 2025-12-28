# Research & Technical Decisions

## 1. OCR Engine

- **Decision**: Tesseract.js v6.0
- **Rationale**:
  - Only viable pure-JS/WASM solution for offline OCR.
  - Supports Web Workers to prevent UI blocking.
  - "Core" version allows loading just the LSTM model for better performance/size ratio.
- **Offline Strategy**:
  - Download `worker.min.js` and `eng.traineddata.gz` and place in `public/tesseract/`.
  - Configure Tesseract `createWorker` to point to these local assets.
  - Prevents runtime CDN blocks and supports true offline usage.

## 2. Image Storage

- **Decision**: Dexie.js (IndexedDB) storing `Blob` objects.
- **Rationale**:
  - `LocalStorage` has 5MB limit; receipts can easily exceed this.
  - Storing as `Blob` is more memory efficient than Base64 strings (33% overhead).
  - Dexie is already the project's persistence layer.

## 3. Image Compression

- **Decision**: `browser-image-compression` library.
- **Rationale**:
  - Simple API wrapper around `Canvas` and `createImageBitmap`.
  - Supports max-width/height resizing (target: 1280px).
  - Supports outputting `Blob` directly.
  - Default quality (0.7) provides good balance for text readability vs size.

## 4. Notifications

- **Decision**: `vue-sonner` (Existing).
- **Rationale**:
  - Already present in `package.json`.
  - "Toast" style is perfect for non-blocking OCR status updates ("OCR started...", "Conflict detected").

## 5. Data Model separation

- **Decision**: Separate `ReceiptImages` table from `Expenses` table.
- **Rationale**:
  - Keeps the main `Expenses` table lightweight for listing/filtering.
  - Allows lazy loading of images only when needed (viewing details).
  - Enables "Drafts" functionality where an image exists without a parent expense.

## 6. Pre-processing for OCR

- **Decision**: Canvas-based simple pre-processing (Grayscale + High Contrast).
- **Rationale**:
  - Tesseract accuracy improves significantly with high-contrast inputs.
  - Can be done during the compression/resize step via a custom canvas pass if `browser-image-compression` doesn't support it natively, or as a secondary lightweight step.
  - _Refinement_: Start with raw compressed image; add pre-processing only if accuracy is poor (< 80%).
