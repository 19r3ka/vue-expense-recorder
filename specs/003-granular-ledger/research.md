# Research: Granular Ledger & Scrooge Index

**Feature**: 003-granular-ledger
**Date**: 2025-12-25

## 1. Auto-Categorization Algorithm

### Unknown

How to implement "Weighted-Majority Heuristic" for categorization while respecting the "Rule-Based" requirement?

### Analysis

- **Goal**: Assign a Category to a specific Line Item (based on description) AND/OR assign a primary Category to the Parent Transaction (based on children).
- **Input**: "Categorization logic must use a weighted-majority heuristic."
- **Interpretation**:
  1.  **Item Level**: Keyword matching (Rule-based). E.g., "Uber" -> "Transportation".
  2.  **Transaction Level**: The parent category is derived from the "Weighted Majority" of its items.
      - _Weighted_: By Amount.
      - _Majority_: The category holding > 50% of the total, or simply the plurality winner.

### Decision

**Hybrid Approach**:

1.  **Item Categorization**: `KeywordMatcher` service. Maps `description.toLowerCase()` tokens to Categories.
2.  **Transaction Categorization**: `WeightedCategory` function.
    - Sum amounts per category.
    - Sort categories by total amount descending.
    - Winner takes all for the "Main" display category of the transaction.
    - Rationale: If I spend $100 at Costco ($80 Groceries, $20 Clothing), the transaction is effectively "Groceries".

## 2. Headless UI for "Pro-Tool" Interaction

### Unknown

Which components to use from Headless UI vs Shadcn (Radix)?

### Analysis

- **Requirement**: "Pro-Tool" interaction, specific "Pro-Tool" interaction that Shadcn doesn't cover natively.
- **Context**: Itemized entry requires rapid, keyboard-driven data entry (Spreadsheet-like).
- **Gap in Shadcn**: Standard `Select` or `Combobox` in Shadcn can be heavy for a dense list of rows, or handle focus management in a "Grid" poorly. Headless UI `Combobox` is lightweight and designed for composability.
- **Conflict Risk**: None, as long as styles don't clash.

### Decision

- Use **Headless UI `Combobox`** for the **Category Selector** inside the Itemized Input Row.
- **Reason**: Excellent support for custom "create option" (e.g., new categories?) and virtualization friendly.
- Use **Headless UI `Menu`** for complex row actions if needed.
- Keep Shadcn for global Layout/Modals/Toasts.

## 3. Financial Health: "Scrooge Index" Math

### Unknown

Exact implementation of "Velocity", "Discipline", "Quality".

### Decision

**Algorithm Specs**:

1.  **Velocity (40%)**:
    - `Pace = dayOfMonth / daysInMonth`
    - `Burn = currentMonthlySpend / totalMonthlyBudget`
    - `Score = (Burn <= Pace) ? 100 : 100 * (Pace / Burn)` (Decay curve).
2.  **Discipline (40%)**:
    - `Overspend = sum(max(0, categorySpend - categoryLimit))`
    - `Penalty = Overspend * 1.5` (normalized to budget context? No, user said raw sum _ 1.5, but that implies units. We will normalize: `PenaltyRatio = Overspend / TotalBudget`. `Score = 100 - (PenaltyRatio _ 150)`. Bounded 0-100.
3.  **Quality (20%)**:
    - `QualityRatio = EssentialSpend / TotalSpend`
    - `Score = QualityRatio * 100`

**New Entity Required**: `Budget`.

- `categoryId`: Category (or 'GLOBAL')
- `limit`: number
- `period`: 'MONTHLY' (MVP)

## 4. Dependencies

### Decision

- Add `@headlessui/vue`.
- Retain `radix-vue` (via Shadcn).
