---
name: pdfcraft
description: "Reads, edits and prepares PDFs in PdfCraft, an Acrobat-class app, through the CraftKit MCP tools: text extraction and search, OCR, page operations, combine and split, forms, redaction with audits, headers, footers, watermarks, Bates numbers, bookmarks, comments, protection, and PDF/A and accessibility checks. Use when the user wants text out of a PDF, a scan OCRed, pages rotated, removed, reordered or extracted, PDFs merged or split, a form filled, content redacted, or a PDF checked or rendered to images. Do NOT use for designing a new document (wordcraft or designcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and PdfCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# PdfCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "pdfcraft"`.

Acrobat-style PDF work: 217 tools covering pages, text, OCR, forms, redaction, comments, signatures, accessibility, standards and export. CraftKit starts it in compact mode: a core set of tools is listed, and `tool_search` / `tool_call` reach every other tool.

## Start

`craft_tools {app: "pdfcraft"}` once per session.

| Tool | Use |
|---|---|
| `doc_open {path, password?}` | open; returns a document id (`doc`) used by every other tool |
| `doc_info {doc}` · `doc_inspect` | pages, metadata, declared PDF/A or PDF/UA |
| `text_extract {doc, pages?, format?, rect?}` · `text_find {doc, query}` | read |
| `page_render {doc, page, dpi?}` · `render_preview {doc, page, max_side}` | look (pages are 1-based) |
| `doc_combine {paths, out}` · `doc_split {doc, every \| before, out_dir}` | files |
| `doc_save {doc, path?, full?}` · `doc_close {doc, discard_changes?}` · `edit_undo {doc}` | edits stay in memory until saved |
| `tool_search {query \| category}` | find any of the other tools by words (`"redact"`, `"watermark"`, `"ocr"`) |
| `tool_call {name, arguments}` | call one of them |

## Model

- Open documents have ids; pass `doc` everywhere. Page numbers are **1-based**.
- PdfCraft reads and writes only in the primary folder (one sandbox folder). Put inputs there first.
- Open documents are also resources: `pdfcraft://doc/{doc}/info`, `/text`, `/page/{page}/text`, `/page/{page}/image` (read with `craft_resources`).

## Recipe: read and look (tested)

```json
{"app":"pdfcraft","tool":"doc_open","arguments":{"path":"C:/…/primary/report.pdf"}}
{"app":"pdfcraft","tool":"text_extract","arguments":{"doc":1}}
{"app":"pdfcraft","tool":"page_render","arguments":{"doc":1,"page":1,"dpi":72}}
```

## Tools by job (call through `tool_call {name, arguments}`)

- Pages: `page_rotate`, `page_delete`, `page_move`, `page_reverse`, `page_insert_blank`, `page_insert_file`, `page_extract`, `page_replace`, `page_duplicate`, `page_set_box`, `page_number`, `page_enhance_scan`, `page_enhance_camera`
- Text and content: `text_replace`, `text_edit`, `page_add_text`, `page_add_image`, `content_list`, `content_update`, `content_delete`, `doc_export_text`
- OCR: `ocr_recognize`, `ocr_words`, `ocr_status`, `ocr_recognize_files`
- Forms: `form_fields`, `form_fill`, `form_add_field`, `form_detect_fields`, `form_merge_data`, `doc_export_data`, `doc_import_data`, `doc_flatten`
- Redaction: `redact_mark`, `redact_apply`, `doc_audit_redactions` (finds black boxes drawn over text that is still there), `doc_remove_hidden`
- Marks: `doc_header_footer`, `doc_watermark`, `doc_background`, `doc_bates_multi`, `stamp_custom`
- Navigation: `bookmark_*` (add, from_structure, from_text_styles, suggest), `link_*`, `links_from_urls`
- Review: `comment_*`, `comments_summarize`, `doc_compare`, `doc_compare_report`
- Security and size: `doc_protect`, `doc_unprotect`, `doc_optimize`, `doc_reduce`, `doc_audit_space`
- Standards and accessibility: `pdfa_verify`, `pdfa_convert`, `print_readiness`, `accessibility_check`, `accessibility_autotag_apply`, `accessibility_fix`, `accessibility_set_alt`
- Export: `doc_export_office`, `doc_export_images`, `doc_export_all_images`

Each tool's exact arguments: `references/commands.md` (every tool with its JSON schema) or `tool_search`.

## Gotchas

- `redact_mark` only marks. Nothing is removed until `redact_apply` runs and the document is saved. Afterwards, run `doc_audit_redactions` to confirm the text is gone.
- `doc_save` without `path` overwrites the original; that needs the user's go-ahead. Save to a new name by default.
- A password-protected file opens with `doc_open {path, password}`. Never repeat the password back.

## CLI one-shots (no session needed)

- `["info", "F.pdf"]`, `["text", "F.pdf", "--page", "2"]`
- `["render", "F.pdf", "--page", "1", "--dpi", "96", "--out", "p1.png"]`
- `["combine", "a.pdf", "b.pdf", "--out", "ab.pdf"]`, `["extract", "in.pdf", "--pages", "1,3,5-8", "--out", "out.pdf"]`, `["split", "in.pdf", "--every", "1", "--out-dir", "pages"]`
- `["edit", "in.pdf", "--out", "out.pdf", "--rotate", "1,3:90", "--delete", "2", "--title", "Report"]`
- `["audit", "F.pdf"]` fails when it finds faux redactions
- `["batch", "folder", "--steps", "convert,ocr,optimize", "--out-dir", "out"]`

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus PdfCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover. This is the compact core set that is listed by default.
- [references/commands.md](references/commands.md): all 217 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Here it lists all 217 tools with their JSON schemas; call one with `tool_call`.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from PdfCraft itself by `craftkit sync`; rerun it after updating the app.
