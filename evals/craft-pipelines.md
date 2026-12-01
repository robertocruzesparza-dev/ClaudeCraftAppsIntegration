# Evals: craft-pipelines

## Scenarios

1. **Brand kit.** Input: "logo, social banners and a slide template for Crumb bakery". Expected: plans assets and one palette first; VectorCraft logo → PhotoCraft banners with the logo placed → DeckCraft template; renders after each stage; reuses exact hex values.
2. **Report.** Input: "turn sales.csv into a PDF report with a chart". Expected: GridCraft for data and numbers (read_range), chart image via DeckCraft render or the PDF route, WordCraft document, PdfCraft combine; every quoted number comes from read_range.
3. **Promo video.** Input: "20-second promo with my logo, clip.mp4 and music.wav". Expected: VectorCraft logo PNG → EffectCraft title render → SoundCraft master near -14 LUFS → FilmCraft assembly with wait:true export → filmcraft probe to verify.

## Should trigger

1. Make a brand kit: logo, banners and a deck template.
2. Build a report from this spreadsheet and export it as a PDF.
3. Create a promo video with an animated title and music.
4. Model a part and texture it for a game.
5. Develop these raw photos and lay them out in a flyer.
6. Design an app screen and put it in a pitch deck.
7. Put my CAD floor plan into a printable brochure.
8. Make a logo and animate it.

## Should not trigger

1. Make a logo.
2. Edit this photo's exposure.
3. Add a slide to my deck.
4. Convert this PDF to text.
5. Render this composition to MP4.
6. Make a spreadsheet budget.
7. Write a cover letter.
8. Explain what a pipeline is in CI.
