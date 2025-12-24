# Feature Specification: Itemized Expense Logging

**Feature Branch**: `002-itemized-expenses`
**Created**: 2025-12-23
**Status**: Draft
**Input**: User description: "Enable itemized expense logging (grocery-style)..."

## Clarifications

### Session 2025-12-23

- Q: How should the Amount field behave when all items are deleted? → A: Revert to Manual Entry: Field becomes editable again, retaining the last calculated sum (or resetting to 0).
- Q: Should items with 0 quantity be allowed? → A: Allow: Quantity 0 is valid. Item total is 0.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Itemized Entry & Calculation (Priority: P1)

As a user, I want to list individual items (like groceries) within a single expense and have the app calculate the total for me, so that I don't have to do mental math or use a separate calculator app.

**Why this priority**: Core functionality requested. Without this, the feature doesn't exist.

**Independent Test**: Open add expense form, add 3 items with different prices/quantities, verify the "Total Amount" field updates automatically to the correct sum. Save and verify data persistence.

**Acceptance Scenarios**:

1. **Given** the expense form, **When** I click "Add Item", **Then** a new line appears asking for Name, Quantity, and Unit Price.
2. **Given** an item with Quantity 2 and Price 10.50, **When** I enter these values, **Then** the item subtotal displays 21.00 immediately.
3. **Given** multiple items in the list, **When** I update any item's price, **Then** the main Expense Total updates to match the sum of all item subtotals.
4. **Given** an expense with items, **When** I attempt to manually change the Expense Total to something _other_ than the sum of items, **Then** the system either reverts the change OR invalidates the form (preventing save) with a warning "Total must match items".

---

### User Story 2 - Smart Description Generation (Priority: P2)

As a user, I want the expense description to be automatically created from my list of items (e.g., "Milk, Eggs..."), so that I don't have to type a summary manually.

**Why this priority**: Significant UX improvement for the "grocery" use case, saving keystrokes.

**Independent Test**: Add items "Apple", "Banana", "Carrot". Trigger generation. Verify description becomes "Apple, Banana, Carrot". Add 4th item. Verify description updates to "Apple, Banana, and 2 others" (or similar summary logic).

**Acceptance Scenarios**:

1. **Given** an expense with items "Milk" and "Bread", **When** I select "Auto-generate Description", **Then** the description field is populated with "Milk, Bread".
2. **Given** an expense with 5 items, **When** I generate description, **Then** it produces a summarized format like "Item1, Item2, and 3 others".
3. **Given** an existing manual description, **When** I add items, **Then** the description is NOT overwritten automatically unless I explicitly opt-in.

---

### User Story 3 - Item Management (Priority: P3)

As a user, I want to easily remove or reorder items during entry, so that I can fix mistakes without restarting.

**Why this priority**: Usability refinement.

**Independent Test**: Add 3 items. Delete the middle one. Verify total updates and item is gone.

**Acceptance Scenarios**:

1. **Given** a list of items, **When** I click the "Delete" icon on an item, **Then** it is removed from the list and the Total is recalculated.
2. **Given** an invalid item (missing name), **When** I try to save, **Then** the specific item row is highlighted with an error.

### Edge Cases

- **Zero Quantity**: Quantity 0 is considered valid. The item total will be 0, and it will contribute 0 to the expense sum. This allows users to use items as placeholders or record free items.
- **Currency Mixing**: All items MUST inherit the parent expense currency. Mixing currencies within a single itemized expense is out of scope.
- **Deleted Items**: If the user deletes all items, the main **Amount** field MUST revert to being manually editable. The value should remain at the last calculated sum to prevent data loss.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST allow adding an unlimited number of `ExpenseItem` entries to an `Expense`.
- **FR-002**: Each `ExpenseItem` MUST capture `name` (string), `quantity` (number, default 1), and `unitPrice` (number).
- **FR-003**: System MUST automatically calculate `item.total = item.quantity * item.unitPrice`.
- **FR-004**: System MUST automatically update the parent `Expense.amount` to equal the sum of all `item.total` values whenever an item changes.
- **FR-005**: System MUST validate that `Expense.amount == sum(items.total)` before saving to the store/database.
- **FR-006**: System MUST provide a 'Magic Wand' icon button next to the description field to generate the `Expense.description` from item names using a summary format (e.g., first 2 items + count).
- **FR-007**: When `items` array is not empty, the `Expense.amount` field should be read-only or strictly validated against the sum.
- **FR-008**: If the `items` array becomes empty (all items deleted), the `Expense.amount` field MUST become manually editable again.
- **FR-009**: The system MUST allow a quantity of 0 for items, treating them as valid entries with a subtotal of 0.

### Key Entities

- **Expense**: (Modified) Added optional `items` list.
- **ExpenseItem**: New sub-entity.
  - `id`: UUID
  - `name`: String
  - `quantity`: Number (>= 0)
  - `unitPrice`: Number
  - `total`: Number (Derived/Calculated)

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Users can add a 10-item grocery receipt in under 45 seconds using the new UI (efficiency).
- **SC-002**: 100% of saved expenses with items have a Total Amount exactly matching the sum of items (data integrity).
- **SC-003**: Smart Description successfully generates a summary string for item lists ranging from 1 to 20 items (functional accuracy).
