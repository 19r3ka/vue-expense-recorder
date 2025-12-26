# Feature Specification: Visual Insights Dashboard

**Feature Branch**: `004-visual-insights-dashboard`  
**Created**: 2025-12-25  
**Status**: Draft  
**Input**: User description: "Implement a Visual Insights Dashboard tracking financial vitality..."

## Clarifications

### Session 2025-12-25

- Q: Should the dashboard support historical month selection? → A: Current + Previous Month (Comparison View)
- Q: How should the Impulse Simulator determine the category of the potential purchase? → A: Explicit Selection (User picks a Category from the list)
- Q: Should we use a dedicated charting library or implement lightweight, custom SVG/CSS components? → A: Hybrid approach (Custom for vitality, library for trends), focusing on performance.
- Q: At what frequency or trigger should the "Pace" vs "Burn" metrics be re-calculated? → A: Fully Reactive (On every store/data change)
- Q: Should the Impulse Simulator support multiple concurrent simulations or "saving" a simulation? → A: Transient Only (Resets on close/refresh)
- Q: When comparing to previous month, should data be normalized? → A: Normalized Progress (Compare Day N of current vs. Day N of previous)
- Q: What is the minimum accessibility standard for visualizations? → A: WCAG 2.1 AA (Double encoding: color + icon/label)
- Q: Should the simulator allow for custom dates? → A: Always Today (Hypothetical spend added to current progress)
- Q: How should the visualization handle a large number of categories? → A: Top 5 + Other (Ranked by spend, group remaining)
- Q: Should the "Burn vs Pace" visual show daily trends or just aggregate totals? → A: Trend Line (Cumulative spend line vs. Budget pace line)

## User Scenarios & Testing

### User Story 1 - Real-time Scrooge Index Visualization (Priority: P1)

As a user, I want to see my current "Scrooge Index" grade (A+ through F) prominently displayed on my dashboard so I can immediately understand my overall financial health.

**Why this priority**: Core identity of the feature; provides the primary feedback loop mentioned in the description.

**Independent Test**: Dashboard displays a letter grade based on existing transaction and budget data.

**Acceptance Scenarios**:

1. **Given** I have existing transactions and budgets, **When** I open the dashboard, **Then** I see a letter grade (e.g., "B+") derived from the Scrooge Index.
2. **Given** I add a large discretionary expense, **When** the dashboard refreshes, **Then** the letter grade decreases accordingly.

---

### User Story 2 - Burn-Rate Progress Visualization (Priority: P1)

As a user, I want to see a visual comparison of my "Burn" (current spending vs monthly budget) against "Pace" (days passed vs total days in month) so I can see if I'm overspending relative to time.

**Why this priority**: Essential for the "immediate feedback on budget velocity" requirement.

**Independent Test**: A visual indicator (chart or progress bar) shows two comparative metrics: Time Elapsed vs Budget Consumed.

**Acceptance Scenarios**:

1. **Given** it is the 15th of a 30-day month (50% Pace), **When** I have spent 40% of my budget, **Then** the visual indicates I am "On Track" or "Under Pace".
2. **Given** it is the 5th of the month (16% Pace), **When** I have spent 50% of my budget, **Then** the visual indicates I am "Overspending" or "Dangerously Ahead of Pace".

---

### User Story 3 - Category Spending Breakdown (Priority: P2)

As a user, I want to see a chart showing my spending breakdown by category for the current month so I can identify where my money is going.

**Why this priority**: Supports User Story 2 by providing the "Why" behind the burn rate.

**Independent Test**: A chart (e.g., Donut or Bar) displays total amounts for each category.

**Acceptance Scenarios**:

1. **Given** multiple transactions in different categories, **When** I view the dashboard, **Then** I see a chart representing the relative weight of each category.

---

### User Story 4 - Impulse Purchase Simulator (Priority: P2)

As a user, I want to enter a potential purchase amount and see how it would impact my current Scrooge Index grade before I actually spend the money.

**Why this priority**: Directly enables the user scenario described in the original prompt.

**Independent Test**: User can input a number and see a "Predicted Grade" or "Delta" indicator.

**Acceptance Scenarios**:

1. **Given** my current grade is "A", **When** I input a $500 impulse purchase amount in the simulator, **Then** the system shows my grade would drop to "B-".

---

### Edge Cases

- **No Budget Defined**: Burn-Rate visualization MUST display a "Set Budget" call-to-action button; Grade Card MUST display a "N/A" dash instead of a calculated grade.
- **First Day of Month**: Pace is nearly 0; any spending will look like significant overspending.
- **Negative Balances/Refunds**: How does "Burn" handle refunds that decrease total spend?

## Requirements

### Functional Requirements

- **FR-001**: System MUST display the "Scrooge Index" letter grade (A+ to F) on the Dashboard.
- **FR-002**: System MUST visualize "Burn" vs "Pace" using a trend line chart comparing cumulative daily spend against a linear budget pace line.
- **FR-003**: System MUST provide a "Category Distribution" visualization limited to the Top 5 categories by total spend, PLUS a high-density "Critical Alert" list showing the Top 3 categories currently exceeding their budget limits.
- **FR-004**: System MUST include an "Impulse Simulator" where users can input an amount and select a Category to see the simulated Scrooge Index impact for the current date.
- **FR-005**: Impulse Simulator state MUST be transient and reset when the dashboard is closed or the view is refreshed.
- **FR-006**: System MUST support toggling between "Current Month" and "Previous Month" views for all insights; when viewing Previous Month, data MUST be normalized to the same day-of-month as the current date for valid velocity comparison.
- **FR-007**: Visualizations MUST update automatically when data in the `expenses` or `budgets` stores changes.
- **FR-008**: System MUST use metric units and monospaced/tabular-nums for all financial figures (per Constitution).
- **FR-009**: Visualizations MUST adhere to WCAG 2.1 AA standards, ensuring that status (e.g., overspending) is conveyed through double-encoding (color plus icons or text labels).

### Key Entities

- **Insight Summary**: A computed object containing the current month's Scrooge Index components (Velocity, Discipline, Quality).
- **Category Spend**: Aggregated data mapping Category to total amount spent in the current period.
- **Simulated Index**: A transient calculation of the Scrooge Index with a hypothetical expense added.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Dashboard visualizations load within 300ms of the app state being initialized.
- **SC-002**: Burn-rate calculations are 100% accurate relative to the authoritative Scrooge Index algorithm.
- **SC-003**: Simulator provides feedback in under 100ms after amount entry.
- **SC-004**: Chart rendering MUST NOT drop below 60fps during interactions (e.g., toggling months).
- **SC-005**: User interactions with the Impulse Simulator (input-to-output) are completed in under 15 seconds for 90% of sessions, indicating efficient decision support.
