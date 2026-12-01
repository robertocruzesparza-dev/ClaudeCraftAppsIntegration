# Evals: wordcraft

## Scenarios

1. **Report.** Input: "a two-page report with a heading, intro and a table". Expected: types text, applies Heading 1 then Normal, insert_table, renders the page, saves DOCX and exportPdf.
2. **Long text.** Input: "turn my Markdown notes into a Word doc". Expected: craft_cli wordcraft convert md to docx, then opens it to style.
3. **Single folder.** Input: input file outside the primary folder. Expected: asks to copy it into the primary folder, since WordCraft reads only there.

## Should trigger

1. Write a cover letter as DOCX.
2. Convert this Markdown to Word.
3. Format this report with headings and a table of contents.
4. Add tracked changes to this contract.
5. Export this document as PDF.
6. Make a résumé in Word format.
7. Insert a table with these numbers.
8. Convert this DOCX to Markdown.

## Should not trigger

1. Lay out a brochure. (designcraft)
2. Make slides. (deckcraft)
3. Edit an existing PDF's pages. (pdfcraft)
4. Write a blog post in my CMS.
5. Proofread this paragraph in chat.
6. Make a spreadsheet. (gridcraft)
7. Create a Google Doc.
8. Explain MLA citation style.
