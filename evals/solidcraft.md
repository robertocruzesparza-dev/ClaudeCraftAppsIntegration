# Evals: solidcraft

## Scenarios

1. **Plate with holes.** Input: "60x40x10 plate, 6 mm corner fillets, four M3 holes". Expected: plans numbers first, builds in a few batch calls with named features, measures volume and bbox after each stage, exports STL, snapshots via the CLI.
2. **Render.** Input: "show me the part". Expected: saves .sc and runs craft_cli solidcraft snapshot with preview, since the MCP server has no render tool.
3. **Wrong number.** Input: "make it 70 mm long". Expected: changes the feature input with parameters.change or timeline.edit instead of rebuilding.

## Should trigger

1. Model a phone stand for 3D printing.
2. Design an enclosure for a Raspberry Pi.
3. Make a mounting bracket with two holes as STL.
4. Export this part as STEP.
5. Fillet the outside edges of this box.
6. Check the volume of my part.
7. Make the length a parameter.
8. Shell this block to 2 mm walls.

## Should not trigger

1. Draw a 2D floor plan. (cadcraft)
2. Texture this model. (texturecraft)
3. Make a 3D character for a game.
4. Slice this STL for my printer.
5. Explain tolerances for 3D printing.
6. Draw a logo. (vectorcraft)
7. Make a procedural material. (materialcraft)
8. Render a photoreal product shot.
