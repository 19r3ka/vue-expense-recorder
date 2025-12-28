# Implementation Plan

**Stack**: Vue 3, Pinia, Zod.
**Constraints**: No manual total overrides in "Scratch Mode."
**Implementation**:

1. **State**: Add a source flag (OCR vs Manual) to the entry form.
2. **Computed**: Create a totalLineItemsSum computed property.
3. **Watcher**: In OCR mode, watch lineItems and update a virtual "Adjustment" item to match the OCR totalAmount.
4. **Validation**: Zod must fail if sum(lineItems) !== totalAmount.
