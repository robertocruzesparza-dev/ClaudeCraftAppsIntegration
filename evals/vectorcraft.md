# Evals: vectorcraft

## Scenarios

1. **Badge logo.** Input: "a round badge logo with a star". Expected: file.new square artboard, draw_shape ellipse and star, add_text at a baseline, render_preview, exports SVG with outlineText, PNG and native file.
2. **Small size check.** Input: "will this work as a favicon?". Expected: exports a 32 px PNG and looks at it.
3. **Icon set.** Input: "six matching icons". Expected: one artboard per icon, consistent stroke widths, export-set prompt or ranged export.

## Should trigger

1. Design a logo for my bakery.
2. Make an icon set for my app.
3. Create a vector illustration of a mountain.
4. Convert this AI file to SVG.
5. Recolor this logo to my brand colors.
6. Make an infographic poster.
7. Trace this sketch into vectors.
8. Make a badge with text on a circle path.

## Should not trigger

1. Retouch this photo. (photocraft)
2. Design an app screen with components. (figcraft)
3. Make a slide deck. (deckcraft)
4. Lay out a magazine. (designcraft)
5. Write SVG code by hand in HTML.
6. Draw a floor plan. (cadcraft)
7. Explain vector vs raster.
8. Animate this logo. (anicraft)
