# Evals: deckcraft

## Scenarios

1. **Five-slide pitch.** Input: "a 5-slide pitch for Crumb bakery". Expected: new_presentation with a theme, fills slide 0's placeholders instead of adding a duplicate title slide, one idea per slide, renders every slide, saves PPTX and PDF.
2. **Side-by-side content.** Input: "bullets on the left, a chart on the right". Expected: uses twoContent or shrinks the body placeholder with shape.setBounds before inserting the chart; checks for overlap in the render.
3. **Live window.** Input: "open it in DeckCraft so I can watch". Expected: craft_live open, then new_presentation or open_presentation first because the window starts on Home.

## Should trigger

1. Make a pitch deck for my startup.
2. Create slides for my lesson on fractions.
3. Turn these notes into a presentation.
4. Add a chart slide with Q1 numbers.
5. Export my deck as PDF.
6. Open this PPTX and fix the fonts.
7. Make a 3-slide briefing in a dark theme.
8. Render slide 2 as an image.

## Should not trigger

1. Design a magazine spread. (designcraft)
2. Write a 10-page report. (wordcraft)
3. Make an Instagram post image. (photocraft)
4. Build a slide component in React.
5. Create a Google Slides add-on.
6. Make a spreadsheet chart. (gridcraft)
7. Present tips for public speaking.
8. Make a reveal.js deck in HTML.
