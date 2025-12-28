# Feature Specification: Receipt Capture & OCR

**Feature Branch**: `007-receipt-capture`
**Created**: 2025-12-27
**Status**: Draft
**Input**: User description: "**What**: On-device receipt capture, attachment, and text recognition system. **Why**: Enable expense validation, reduce manual entry, support offline workflows."

## Clarifications

### Session 2025-12-27

- Q: How should receipt images be handled for storage? → A: Resize to max 1280px (optimized for OCR/storage).
- Q: When should OCR processing trigger? → A: Automatically (runs in background on attach).
- Q: How to handle OCR conflicts with manual entry? → A: Prompt user to resolve conflicts (toast/banner).
- Q: How should the relationship between Expense and ReceiptImage be modeled? → A: Foreign Key in Expense (`receiptImageId`).
- Q: What happens to the receipt image when an expense is deleted? → A: Cascade Delete (delete image with expense).

## User Scenarios & Testing

### User Story 1 - Capture & Link (Priority: P1)

As a user entering a new expense, I want to capture a photo of the receipt directly from the form, so I can immediately attach proof of purchase.

**Why this priority**: Core functionality for validating expenses.

**Independent Test**: Can be tested by opening the "New Expense" form, clicking the camera icon, capturing/selecting an image, and verifying it is attached to the saved expense.

**Acceptance Scenarios**:

1. **Given** I am on the "New Expense" form, **When** I tap the "Camera" icon, **Then** the device camera/file picker opens.
2. **Given** I have selected an image, **When** I save the expense, **Then** the image is resized to max 1280px, stored locally, and linked to the expense record via `receiptImageId`.
3. **Given** an attached image, **When** I view the expense in the ledger, **Then** a "paperclip" icon indicates the attachment.

---

### User Story 2 - View & Manage Attachments (Priority: P1)

As a user reviewing my ledger, I want to view the attached receipt in full screen and delete it if incorrect, so I can verify details or fix mistakes.

**Why this priority**: Essential for reviewing and managing the captured data.

**Independent Test**: Can be tested by tapping the attachment icon on an expense and verifying the image preview and delete functionality.

**Acceptance Scenarios**:

1. **Given** an expense with an attachment, **When** I tap the paperclip icon, **Then** a modal opens displaying the image with zoom capabilities.
2. **Given** the image preview is open, **When** I tap "Delete", **Then** the attachment is removed from the expense and storage after confirmation.

---

### User Story 3 - Retroactive Attach (Priority: P2)

As a user who forgot to attach a receipt earlier, I want to add a photo from my gallery to an existing expense, so I can complete my records later.

**Why this priority**: Supports flexible workflows where users might not have time to capture immediately.

**Independent Test**: Can be tested by opening an existing expense (via Rectification Sheet) and adding an image.

**Acceptance Scenarios**:

1. **Given** an existing expense without an attachment, **When** I open the edit sheet, **Then** I see an option to "Add Receipt".
2. **Given** I add an image to an existing expense, **When** I save, **Then** the image is persisted and linked.

---

### User Story 4 - Quick Capture (Pending Queue) (Priority: P3)

As a user in a hurry, I want to just snap a photo of a receipt without filling details, so I can process it later.

**Why this priority**: Reduces friction at the point of sale.

**Independent Test**: Can be tested by using a "Quick Capture" button on the dashboard to save an image as a "Pending" item.

**Acceptance Scenarios**:

1. **Given** the dashboard, **When** I tap "Quick Capture", **Then** I can take a photo and save it immediately as a `ReceiptImage` without an associated `expenseId`.
2. **Given** a saved pending receipt, **When** I later open the app, **Then** I see a "Processing Queue" or "Pending Receipts" list.

---

### User Story 5 - OCR Parsing (Priority: P4)

As a user processing a receipt, I want the app to automatically extract the amount, date, and merchant, so I don't have to type them manually.

**Why this priority**: significantly enhances user experience by reducing data entry.

**Independent Test**: Can be tested by uploading a clear receipt image and verifying the form fields are auto-populated.

**Acceptance Scenarios**:

1. **Given** I attach a receipt image, **When** the OCR process completes automatically in the background, **Then** the Amount, Date, and Merchant fields are populated/suggested.
2. **Given** OCR results are available, **When** I review the form, **Then** I can accept or edit the suggested values.

---

## Requirements

### Functional Requirements

- **FR-001**: The system MUST support capturing images via device camera and selecting from gallery.
- **FR-002**: The system MUST store images locally (IndexedDB/Blob) to support offline usage (Offline-First).
- **FR-003**: The system MUST allow linking one image to one expense (1:1 relationship initially).
- **FR-004**: The system MUST provide a UI to view, zoom, and delete attached images.
- **FR-005**: The system MUST implement a "Pending Receipt" entity (ReceiptImage without expenseId) for quick capture without full expense details.
- **FR-006**: The system SHOULD perform OCR on attached images automatically in the background (client-side or offline-capable preferred, e.g., Tesseract.js).
- **FR-007**: The system MUST NOT upload images to any remote server (Strict Local Privacy for this version).
- **FR-008**: The system MUST resize all incoming images to a maximum width/height of 1280px before storage.
- **FR-009**: The system MUST NOT overwrite manual user input with OCR data without user confirmation (e.g., via a toast or banner notification).
- **FR-010**: The system MUST implement a "Cascade Delete" policy: deleting an Expense record MUST automatically delete its associated `ReceiptImage` to prevent data bloating.

### Key Entities

- **ReceiptImage**:

  - `id`: UUID
  - `blob`: Binary data of the image (resized to max 1280px)
  - `mimeType`: String (image/jpeg, etc.)
  - `createdAt`: Timestamp
  - `expenseId`: UUID (optional, nullable for pending)

- **Expense** (Extended):
  - `receiptImageId`: Reference to ReceiptImage (Foreign Key)

## Success Criteria

### Measurable Outcomes

- **SC-001**: Image capture to "attached" state takes < 2 seconds on supported devices.
- **SC-002**: Local storage usage for images is optimized (max 1280px, compressed to < 500KB per image).
- **SC-003**: OCR accuracy for Total Amount is > 80% for clear, printed receipts.
- **SC-004**: Offline functionality works 100% of the time (no network requests for saving/viewing).

## Edge Cases & Error Handling

- **EC-001 (Permissions)**: If camera access is denied, the system MUST show a friendly helper message instructing the user to enable permissions or use the File Picker fallback.
- **EC-002 (Corrupted Files)**: If an uploaded image fails to decode or compress, the system MUST display an error toast ("Invalid image format") and prevent saving the record.
- **EC-003 (Concurrency)**: The system MUST process OCR tasks sequentially to avoid memory spikes on low-end devices. If multiple images are queued (via Drafts), they process one by one.
- **EC-004 (Interruption)**: If a user deletes a "Scanning" draft/expense, the system MUST cancel the associated background worker task and clean up any partial data.
- **EC-005 (Retry)**: If OCR fails or times out, the system MUST provide a "Retry Scan" button on the draft/expense item.
