# Feature Specification: Strict Schema Refactor

**Feature Branch**: `001-strict-schema-refactor`
**Created**: 2025-12-23
**Status**: Draft
**Input**: User description: "Establish strict typing and centralized schemas..."

## Clarifications

### Session 2025-12-23

- Q: How should existing records with invalid enums be handled? → A: Transform on Read: Map invalid categories/currencies to a default "Unknown" or "Other" enum value when loading from DB.
- Q: What is the fallback for missing location labels? → A: Empty String: Store as "" and UI decides how to show fallback (Option A).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Reliable Expense Entry (Priority: P1)

As a user, I want to ensure that every expense I record has valid data (currency, category, and correct totals) so that my financial records are trustworthy and consistent.

**Why this priority**: Preventing invalid data is the core purpose of this refactor; without it, the application state remains fragile.

**Independent Test**: Can be tested by attempting to save expenses with invalid enum values or mismatched totals via the store and verifying they are rejected before reaching the database.

**Acceptance Scenarios**:

1. **Given** an expense with a list of items, **When** the sum of item totals does not match the parent amount, **Then** the system must reject the save operation with a validation error.
2. **Given** an expense input, **When** a category or currency is selected that is not in the strict allowed list, **Then** the system must prevent the creation of the expense object.
3. **Given** a valid expense with optional items, **When** it is saved, **Then** it is persisted with all fields strictly typed.
4. **Given** existing legacy data with an invalid category (e.g. "OldCategory"), **When** the application loads the expense list, **Then** the category is automatically mapped to "Other" (or equivalent valid enum) in the application state without crashing.

---

### User Story 2 - Offline Location Context (Priority: P2)

As a user, I want my expense locations to retain their human-readable addresses even when I am offline, so that I can review where I spent money without an internet connection.

**Why this priority**: Enhances the user experience by making location data useful in offline-first scenarios, which is a key app characteristic.

**Independent Test**: Load the app, fetch a location for an expense, disconnect network, reload app/view, and verify the address string is still displayed.

**Acceptance Scenarios**:

1. **Given** a location selected via map/geolocation, **When** the expense is saved, **Then** the human-readable address label is cached within the `Location` schema object.
2. **Given** an offline device, **When** viewing an existing expense history, **Then** the location name is displayed without triggering a geocoding API call.

---

### User Story 3 - Predictable Error Handling (Priority: P3)

As a developer (and indirectly user), I want specific error types when operations fail, so that the UI can show helpful messages instead of generic "Something went wrong" alerts.

**Why this priority**: Improves maintainability and user trust by handling edge cases gracefully.

**Independent Test**: Simulate specific failures (e.g., storage full, validation error) and verify the store returns a typed error object that the UI can distinguish.

**Acceptance Scenarios**:

1. **Given** a database write failure, **When** `createExpense` is called, **Then** it returns a specific `IndexedDBError` type, not a generic catch-all.
2. **Given** a schema validation failure, **When** `createExpense` is called, **Then** it returns a specific `ValidationError` describing the field.

### Edge Cases

- **Invalid Data Migration**: Existing data with invalid categories/currencies must be mapped to a fallback "Other" or "Unknown" enum value during the read process to prevent application crashes or type errors.
- **Geocoding Failure**: If a human-readable address cannot be retrieved (offline or API error), the `label` field in the `Location` schema MUST be set to an empty string `""`. The UI should then fall back to displaying raw coordinates or a "Location not labeled" placeholder.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST define a single strict `Expense` interface that serves as the source of truth for all components.
- **FR-002**: The `Expense` schema MUST include an integrity check where `parent_amount == sum(items.total)` if items are present.
- **FR-003**: `Category` and `Currency` MUST be defined as strict TypeScript Enums, rejecting any arbitrary strings.
- **FR-004**: The Expense Store MUST be refactored to remove all instances of `any` type, replacing them with the new `Expense` and `ExpenseItem` interfaces.
- **FR-005**: `createExpense` and `readExpenses` actions MUST return typed results (e.g., `Result<Expense[], AppError>`).
- **FR-006**: Map logic from `MyGeolocationInput` MUST be extracted into a composable `useGeolocationMap` that returns reactive refs.
- **FR-007**: Formatting logic for currencies and dates MUST be moved to a shared `formatters.ts` utility module.
- **FR-008**: The `Location` schema MUST include a field for a cached human-readable address string (non-nullable string).
- **FR-009**: The `readExpenses` action MUST intercept invalid enum values from the database and map them to a valid "Other" fallback enum to ensure type safety in the UI.
- **FR-010**: The system MUST store an empty string in the location label field if geocoding is unavailable at the time of record creation.

### Key Entities

- **Expense**: Core entity containing ID, user, description, money details, and metadata.
- **ExpenseItem**: Sub-entity for detailed line items (name, qty, price, total).
- **Location**: Geopoint data plus cached address label (guaranteed non-nullable string).
- **Category (Enum)**: Fixed list of allowable expense categories.
- **Currency (Enum)**: Fixed list of allowable ISO currency codes.
- **AppError (Union)**: Discriminated union of possible system errors (Validation, Storage, Network).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Zero occurrences of `any` type within the `stores/expenses.ts` file.
- **SC-002**: 100% of unit tests for the Expense Integrity Rule pass (valid totals pass, invalid totals fail).
- **SC-003**: All currency and date formatting in the UI imports from the shared utility module (0 duplication detected).
- **SC-004**: Users can view address details for previously saved expenses while device is in Airplane Mode.
