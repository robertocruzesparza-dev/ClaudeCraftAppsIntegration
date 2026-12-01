# Evals: cadcraft

## Scenarios

1. **Room plan.** Input: "4 m by 3 m room with a 90 cm door, as DXF and PDF". Expected: new_drawing metric, command_line rectangles and lines in millimetres, dimensions, renders with a white background, saves DXF and PDF.
2. **Y axis.** Input: "put the window on the top wall". Expected: places it at the larger y value (y up in CADCraft), not the smaller.
3. **Exact numbers.** Input: "is the bedroom 12 square metres?". Expected: checks with query_entities or inspect_drawing coordinates, not from the picture.

## Should trigger

1. Draw a floor plan of my kitchen.
2. Convert this DWG to PDF.
3. Make a laser-cut profile for a bracket as DXF.
4. Add dimensions to this drawing.
5. Hatch the walls in this plan.
6. Open plan.dxf and tell me the layers.
7. Draft a site plan with a 10 m setback line.
8. Plot this drawing to PNG.

## Should not trigger

1. Model a 3D enclosure for printing. (solidcraft)
2. Design a vector logo. (vectorcraft)
3. Make an org chart.
4. Draw a diagram in Mermaid.
5. Calculate beam loads.
6. Edit a photo of my house. (photocraft)
7. Make an infographic. (vectorcraft)
8. Explain AutoCAD keyboard shortcuts.
