# Data Model: Dashboard Analytics

## Computed Entities

### DashboardInsights

_Aggregated state for the current viewing period._

| Field          | Type    | Description                       |
| :------------- | :------ | :-------------------------------- |
| `scroogeIndex` | Number  | 0-100 score                       |
| `grade`        | String  | A+ through F                      |
| `totalSpend`   | Number  | Sum of all current month expenses |
| `burnRate`     | Number  | `totalSpend / globalBudget`       |
| `pace`         | Number  | `currentDay / totalDaysInMonth`   |
| `isOverPace`   | Boolean | True if burnRate > pace           |

### CategoryAggregate

_Distribution data._

| Field        | Type   | Description          |
| :----------- | :----- | :------------------- |
| `category`   | String | Name                 |
| `total`      | Number | Summed amount        |
| `percentage` | Number | Ratio of total spend |

### SimulationResult

_Output of the Impulse Simulator._

| Field            | Type   | Description                    |
| :--------------- | :----- | :----------------------------- |
| `baseGrade`      | String | Current grade                  |
| `projectedGrade` | String | Grade after hypothetical spend |
| `gradeDelta`     | Number | Difference in scrooge index    |

## Validation Rules

1. **Temporal Boundaries**: Aggregates MUST strictly filter by ISO Date strings matching the current UTC month boundaries.
2. **Empty States**: If `globalBudget === 0`, `burnRate` MUST default to 0 and `grade` should indicate "No Budget Set".
