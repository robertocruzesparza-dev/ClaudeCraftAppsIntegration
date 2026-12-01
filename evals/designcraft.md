# Evals: designcraft

## Scenarios

1. **Flyer.** Input: "a Letter flyer for a jazz night". Expected: swatches first, frames with rect corners, caret plus edit.selectAll plus type.char for text, fills graphic frames, renders, exports PDF.
2. **Overset text.** Input: long copy in a small frame. Expected: checks inspect_document for overset and enlarges, threads or edits; never leaves text overset.
3. **Print check.** Input: "is this ready for the printer?". Expected: runs craft_cli designcraft validate-pdf with --standard x4 and reports findings.

## Should trigger

1. Lay out a tri-fold brochure.
2. Make a print-ready poster PDF with bleed.
3. Design a newsletter with two columns.
4. Typeset this book chapter.
5. Create a catalog page with product photos.
6. Export my layout as EPUB.
7. Make a flyer with real typography.
8. Check this PDF against PDF/X-4.

## Should not trigger

1. Make a slide deck. (deckcraft)
2. Write a letter as DOCX. (wordcraft)
3. Make a quick Instagram graphic. (photocraft)
4. Design a web landing page. (figcraft)
5. Build an HTML email template.
6. Edit text in an existing PDF. (pdfcraft)
7. Draw a logo. (vectorcraft)
8. Explain kerning.
