# Feature Specification: Granular Ledger Data Layer

**Feature Branch**: `003-granular-ledger`
**Created**: 2025-12-25
**Status**: Draft
**Input**: User description: "Implement a robust data layer that supports itemized transactions and sophisticated financial health scoring..."

## User Scenarios & Testing

### User Story 1 - Itemized Transaction Entry (Priority: P1)

As a user, I want to break down a single transaction into multiple line items to accurately record mixed spending (e.g., Grocery vs. Entertainment).

**Why this priority**: Core functionality required to move from Flat to Granular Ledger.
**Independent Test**: Can create a transaction with multiple items, verifying persistence.

**Acceptance Scenarios**:

1. **Given** a new transaction form, **When** I add a line item with Amount, Description, and Category, **Then** it is visually listed.
2. **Given** a transaction with items, **When** I save, **Then** the total transaction and all sub-items are stored.

### User Story 2 - Data Integrity & Validation (Priority: P1)

As a user, I want the system to prevent saving if line items do not match the transaction total, ensuring ledger accuracy.

**Why this priority**: Essential for data reliability ("Integrity" goal).
**Independent Test**: Try to save a transaction where Item Sum != Total, verify rejection.

**Acceptance Scenarios**:

1. **Given** a transaction of $100, **When** I add items summing to $90 and try to save, **Then** the system shows a validation error.
2. **Given** a transaction of $100, **When** I add items summing to $100, **Then** the save is allowed.

### User Story 3 - Financial Health Scoring (Scrooge Index) (Priority: P2)

As a user, I want to see a "Scrooge Index" score that grades my spending behavior based on velocity, discipline, and spending quality.

**Why this priority**: Delivers the "Financial Precision" value.
**Independent Test**: Enter known "Bad" spending (all discretionary, over budget), verify low score. Enter "Good" spending, verify high score.

**Acceptance Scenarios**:

1. **Given** I am under budget and early in the month, **When** the score is calculated, **Then** I receive a high "Velocity" sub-score.
2. **Given** I have overspent in "Dining Out", **When** the score is calculated, **Then** I receive a penalty in the "Discipline" sub-score.
3. **Given** most of my spending is on "Rent" (Essential), **When** the score is calculated, **Then** the "Quality" sub-score is boosted.

### User Story 4 - Auto-Categorization (Priority: P3)

As a user, I want the system to automatically suggest categories and descriptions based on predefined rules to save time.

**Why this priority**: "Automation" goal.
**Independent Test**: Enter an item with a recognized keyword (e.g., "Uber"), verify "Transportation" is auto-selected.

**Acceptance Scenarios**:

1. **Given** I type "Nintendo" in a line item, **When** I tab away, **Then** "Entertainment" is auto-selected as category.
2. **Given** I enter a transaction with no manual category, **When** a keyword match exists, **Then** the category is populated automatically.

## Requirements

### Functional Requirements

- **FR-001**: System MUST support storage of `TransactionItem` entities linked to a parent `Transaction` (Expense).
- **FR-002**: `TransactionItem` MUST include: `amount`, `description`, `category`.
- **FR-003**: System MUST enforce that `sum(items.amount) === transaction.amount` before persistence (Zod refinement).
- **FR-004**: System MUST calculate the "Scrooge Index" (0-100) based on three weighted factors:
  - **Velocity Factor (40%)**: Compare `Current Spend / Total Budget` (Burn) vs `Current Day / Total Days` (Pace). If `Burn <= Pace`, score 100. Else, score drops proportionally.
  - **Discipline Factor (40%)**: Penalize category overspending. Penalty = `Sum(Over-budget Amount per Category) * 1.5`. Score reduces from 100 based on penalties.
  - **Quality Factor (20%)**: Ratio of `Essential Spend / Total Spend`. Higher ratio = higher score. Requires categories to be flagged as "Essential" or "Discretionary".
- **FR-005**: System MUST provide auto-categorization using a **local, rule-based engine** (zero latency/cloud).
  - Logic: Keyword matching against item description.
  - Output: Category and synthesized description.
- **FR-006**: System MUST support `Budget` definitions (Global and Per-Category) to support the Scrooge Index.

### Key Entities

- **Transaction (Expense)**: Parent entity (Total, Date, Merchant, Type).
- **TransactionItem**: Child entity (Amount, Category, Description).
- **Budget**: New entity (Category, Limit, Period).
- **Category Metadata**: Extension to existing categories to include `type` (Essential | Discretionary).

## Success Criteria

### Measurable Outcomes

- **SC-001**: Users can successfully save itemized transactions with 100% integrity (0 invalid sums stored).
- **SC-002**: System correctly rejects 100% of transactions where item sums do not match the total.
- **SC-003**: "Scrooge Index" calculation completes in < 200ms.
- **SC-004**: Auto-categorization correctly identifies > 80% of items in a standard test set of 50 common expenses.
- **SC-005**: All defined categories have an associated "Essential" or "Discretionary" classification.
