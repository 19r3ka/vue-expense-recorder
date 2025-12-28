# Smart Itemization Reconciliation

**Why**: To eliminate data mismatches between OCR totals and line-item sums.
**Scenarios**:

1. **OCR Correction**: When loading a pending receipt, the app calculates the Delta (Total - Sum of Items). If Delta > 0, it adds an "Uncategorized/Other" line item.
2. **Manual Sync**: When creating from scratch, the "Total" field is disabled/read-only and strictly reflects the sum of user-added items.
