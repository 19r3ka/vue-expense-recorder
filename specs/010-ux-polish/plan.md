# Implementation Plan

**Stack**: Vue 3, Lucide Icons, Date-fns.
**Constraints**: No "dead ends"—every empty view must have a CTA.
**Implementation**:

1. **Header**: Update Ledger header to format(currentDate, "MMMM yyyy").
2. **Empty States**: Create a BaseEmptyState component with slots for Icon, Title, and Action Button.
3. **Persistence**: Store defaultCurrency and defaultLocation in Pinia settingsStore.
4. **Map**: Use navigator.geolocation on first boot to set the persistent default center.
