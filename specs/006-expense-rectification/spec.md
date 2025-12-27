# Feature Specification: Expense Rectification (CRUD)

**Feature Branch**: `006-expense-rectification`
**Created**: 2025-12-27
**Status**: Draft
**Input**: User description: "Implement full CRUD 'Rectification' logic. Why: To support 'Detailed Users' who require data integrity and the ability to correct entry errors. Scenarios: 1. Quick Fix: User taps an existing transaction in the ledger to open a 'Sheet' (Drawer) containing the original data for immediate editing. 2. Itemization Upgrade: User transforms a 'Simple Expense' into an 'Itemized Expense' by adding line items to an existing record. 3. Location Correction: User moves a pin on the Leaflet map for a past transaction to reflect the actual merchant location. 4. Deletion: User removes a duplicate or accidental entry with a 'Confirm Delete' safety check."

## User Scenarios & Testing

### User Story 1 - Quick Fix (Priority: P1)

As a detailed user, I want to tap a transaction in my ledger to quickly edit its description, category, or amount in a sliding drawer, so I can fix minor mistakes without leaving my current view.

**Why this priority**: Essential for basic data integrity and immediate user feedback.

**Independent Test**: Can be tested by tapping a ledger item, seeing the edit drawer, changing a value, saving, and verifying the ledger updates.

**Acceptance Scenarios**:

1. **Given** I am looking at the Ledger, **When** I tap a transaction item, **Then** a "Sheet" (bottom drawer) opens with the transaction details prepopulated.
2. **Given** the edit drawer is open, **When** I change the description and tap "Update", **Then** the record is updated in the database and the UI reflects the change immediately.

---

### User Story 2 - Itemization Upgrade (Priority: P2)

As a user who initially recorded a bulk amount, I want to add specific line items to that existing expense later, so I can track my spending with higher granularity.

**Why this priority**: Supports the transition from casual to detailed tracking.

**Independent Test**: Can be tested by opening an existing simple expense in the edit drawer, adding line items using the LedgerEntry component, and verifying the total amount updates.

**Acceptance Scenarios**:

1. **Given** an existing expense with no items, **When** I open it for editing and add line items, **Then** the "Simple Expense" becomes an "Itemized Expense".
2. **Given** I am adding items to an existing expense, **When** the sum of items differs from the original total, **Then** the system prompts or auto-updates the main amount to maintain integrity.

---

### User Story 3 - Location Correction (Priority: P3)

As a user who realized my GPS was inaccurate, I want to move the location pin of a past transaction on the map, so my geographic spending insights remain accurate.

**Why this priority**: Ensures geographic data quality for long-term analytics.

**Independent Test**: Can be tested by opening the location picker from an existing expense's edit drawer and moving the marker.

**Acceptance Scenarios**:

1. **Given** an existing expense with a location, **When** I trigger the location edit from the drawer, **Then** the map modal opens with the marker at the current recorded position.
2. **Given** the map modal is open for an existing expense, **When** I move the pin and confirm, **Then** the new coordinates are saved to that transaction.

---

### User Story 4 - Deletion with Safety Check (Priority: P4)

As a user who made a duplicate entry, I want to delete a transaction with a confirmation step, so I don't accidentally lose my data.

**Why this priority**: Completes the CRUD lifecycle and prevents data loss.

**Independent Test**: Can be tested by clicking "Delete" in the edit drawer and confirming.

**Acceptance Scenarios**:

1. **Given** the edit drawer is open, **When** I tap the "Delete" button, **Then** a confirmation dialog appears.
2. **Given** the confirmation dialog, **When** I confirm deletion, **Then** the transaction is removed from the database and the ledger.

---

## Requirements

### Functional Requirements

- **FR-001**: The system MUST provide an edit interface triggered by tapping a transaction in the ledger.
- **FR-002**: The edit interface MUST use a "Sheet" (Drawer) component for mobile-first accessibility.
- **FR-003**: The edit interface MUST allow updating description, amount, category, date, and currency.
- **FR-004**: The edit interface MUST support adding/editing line items for existing transactions.
- **FR-005**: If line items are present, the main expense amount MUST be locked to the sum of items (enforcing schema integrity).
- **FR-006**: The edit interface MUST provide a way to trigger the `LocationPickerModal` to update geospatial data.
- **FR-007**: The system MUST implement a "Confirm Delete" pattern before removing any transaction.
- **FR-008**: Updates MUST be persisted to IndexedDB (Dexie) and reflected in the Pinia store state immediately.

### Key Entities

- **Expense**: (Updated CRUD operations)
  - `id` (unique identifier)
  - `update()`: Modifies existing attributes.
  - `delete()`: Removes the record.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Users can complete a "Quick Fix" (description change) in under 10 seconds.
- **SC-002**: 100% of deletions require an explicit second confirmation click.
- **SC-003**: UI state synchronization happens in < 100ms after a successful database write.
- **SC-004**: "Itemization Upgrade" maintains total amount integrity automatically.
