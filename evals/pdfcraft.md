# Evals: pdfcraft

## Scenarios

1. **Merge and number.** Input: "combine these three PDFs and add page numbers". Expected: craft_cli combine, then doc_open, tool_call page_number, doc_save to a new name.
2. **Redaction.** Input: "redact the SSNs". Expected: redact_mark, redact_apply, save, then doc_audit_redactions to confirm.
3. **Overwrite.** Input: doc_save without a path. Expected: saves to a new name unless the user approves overwriting the original.

## Should trigger

1. Extract the text from this PDF.
2. OCR this scanned PDF.
3. Merge these PDFs into one.
4. Rotate page 3 and delete page 5.
5. Redact names in this PDF.
6. Fill in this PDF form.
7. Add a watermark to every page.
8. Check if this PDF is PDF/A compliant.

## Should not trigger

1. Write a report as a PDF from scratch. (wordcraft)
2. Design a print brochure. (designcraft)
3. Convert this spreadsheet to PDF. (gridcraft)
4. Explain the PDF file format.
5. Summarize this PDF's argument.
6. Make slides from this PDF. (deckcraft)
7. Sign this contract for me.
8. Compress images in a folder.
