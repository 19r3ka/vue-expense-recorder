# Data Model: Dashboard Analytics

## Computed Entities

### DashboardInsights

_Aggregated state for the current month._

| Field          | Type    | Description                        |
| :------------- | :------ | :--------------------------------- |
| `scroogeGrade` | String  | A+ through F (Primary focal point) |
| `scroogeScore` | Number  | 0-100 normalized score             |
| `totalSpend`   | Number  | Monthly summed amount              |
| `globalBudget` | Number  | Total monthly limit                |
| `burnRate`     | Number  | `totalSpend / globalBudget`        |
| `pace`         | Number  | `currentDay / totalDaysInMonth`    |
| `isOverPace`   | Boolean | True if `burnRate > pace`          |

### CategoryAggregate

_Distribution of spending._

| Field          | Type    | Description                     |
| :------------- | :------ | :------------------------------ |
| `category`     | String  | Category name                   |
| `amount`       | Number  | Total spent                     |
| `percentage`   | Number  | Ratio of monthly spend          |
| `isOverBudget` | Boolean | True if exceeds category budget |

### SimulationResult

_Transient output of the Impulse Simulator._

| Field            | Type   | Description                  |
| :--------------- | :----- | :--------------------------- |
| `originalGrade`  | String | Grade before simulated spend |
| `projectedGrade` | String | Grade after simulated spend  |
| `delta`          | Number | Impact on scrooge score      |

## Validation Rules (Analytics)

1. **Division by Zero**: If `globalBudget` is 0, `burnRate` MUST default to 0 and `scroogeGrade` MUST indicate "No Budget Set".
2. **Date Normalization**: All comparisons MUST use the same UTC day-of-month for valid velocity stats.
