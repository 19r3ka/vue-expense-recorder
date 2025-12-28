# Implementation Plan

**Stack**: Leaflet (fitBounds, flyTo).
**Constraints**: Use a watch on the markers array.
**Implementation**:

1. **Bounds**: Use L.latLngBounds(markers) to calculate the box.
2. **Padding**: Apply padding: [50, 50] in fitBounds to prevent markers from hitting screen edges.
3. **Dynamics**: Use flyTo for single points and fitBounds for multiple points.
4. **Limits**: Set maxZoom: 16 to prevent "over-zooming" on single transactions.
