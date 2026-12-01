---
name: wordcraft
description: "Writes and formats documents in WordCraft, a Word-class app, through the CraftKit MCP tools: styles and headings, lists, tables, pictures, footnotes, fields, tracked changes and comments, mail merge, citations, and conversions between DOCX, PDF, Markdown, HTML, ODT, RTF, LaTeX and text. Use when the user wants a report, letter, memo, essay, résumé, manuscript or contract as DOCX or PDF, tracked changes, or a document converted between those formats. Do NOT use for designed print layouts (designcraft) or slides (deckcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and WordCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# WordCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "wordcraft"`.

Word-style word processing. Reads DOCX, DOC, ODT, RTF, HTML, Markdown and text; writes all of those plus PDF, PNG, LaTeX and Word XML. Several documents can be open at once.

## Start

`craft_tools {app: "wordcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `new_document {template?}` · `open_document {path}` | opens and makes it active |
| `type_text {text, paragraphs?}` | types at the caret; `paragraphs: true` makes each line a paragraph |
| `execute {command, params}` · `batch {commands}` · `list_commands {query}` | every command |
| `insert_table {values, header?, style?}` | a table from a 2D array |
| `select_text {text, occurrence?}` | select by content, then format it |
| `get_text` · `inspect_document` | read back structure, styles, positions |
| `render_page {page, scale}` | look at a page (1-based) |
| `save_document {path}` | by extension: `.docx`, `.odt`, `.rtf`, `.html`, `.md`… |
| `list_documents` | ids for the `doc` param |

## Model

- Positions are `{story: "body", path: [block, (row, cell, block)…], off: byteOffset}`; most of the time you work at the caret and with `select_text` instead.
- Styles apply to the caret's paragraph: `execute para.style {style: "Heading 1"}`. After a heading, start a new paragraph and set `Normal` again.
- CraftKit starts WordCraft with `--author Claude` (configurable), so tracked changes and comments carry that name.

## Recipe: short report (tested)

```json
{"app":"wordcraft","tool":"new_document","arguments":{}}
{"app":"wordcraft","tool":"type_text","arguments":{"text":"CraftKit Report"}}
{"app":"wordcraft","tool":"execute","arguments":{"command":"para.style","params":{"style":"Heading 1"}}}
{"app":"wordcraft","tool":"execute","arguments":{"command":"text.newParagraph","params":{}}}
{"app":"wordcraft","tool":"execute","arguments":{"command":"para.style","params":{"style":"Normal"}}}
{"app":"wordcraft","tool":"type_text","arguments":{"text":"First paragraph.\nSecond paragraph.","paragraphs":true}}
{"app":"wordcraft","tool":"insert_table","arguments":{"header":true,"values":[["App","Kind"],["PhotoCraft","Raster"],["VectorCraft","Vector"]]}}
{"app":"wordcraft","tool":"select_text","arguments":{"text":"Second"}}
{"app":"wordcraft","tool":"execute","arguments":{"command":"format.bold","params":{}}}
{"app":"wordcraft","tool":"render_page","arguments":{"page":1,"scale":0.8}}
{"app":"wordcraft","tool":"save_document","arguments":{"path":"C:/…/primary/report.docx"}}
{"app":"wordcraft","tool":"execute","arguments":{"command":"file.exportPdf","params":{"path":"C:/…/primary/report.pdf"}}}
```

Long text: write it in Markdown and convert in one step with `craft_cli {app: "wordcraft", args: ["convert", "draft.md", "draft.docx"]}`, then open the DOCX to style it. Headings, lists, tables and emphasis carry over.

## Command families

`text.*` (insert, newParagraph, pageBreak), `para.*` (59: style, alignment, spacing, indents), `format.*` (41: bold, italic, font, size, color), `styles.*`, `list.*` (define, multilevelPreset), `table.*` (48), `insert.*` (table, picture and more), `references.*` (toc, updateToc, footnote, endnote, caption, sources), `review.*` (track changes, comments, accept/reject), `layout.*` (margins, orientation, columns, sections), `mailings.*` (merge), `file.*` (save, saveAs, exportPdf, exportPng). The full list with params is in `references/commands.md`.

## Gotchas

- `render_page` shows spelling squiggles; the exported PDF does not.
- WordCraft reads and writes only in the primary folder (one sandbox folder). Put inputs there first.
- Paper size follows the system region (A4 or Letter). Set it explicitly with the layout commands when it matters.
- A password-protected file opens with `open_document {path, password}`; never echo the password back.

## CLI one-shots

- `["convert", "in.docx", "out.pdf"]`, `["convert", "in.md", "out.docx"]`, `["convert", "in.docx", "out.md"]`
- `["text", "file.docx"]`, `["info", "file.docx"]`, `["inspect", "file.docx"]`
- `["render", "file.docx", "page.png", "--page", "1"]`
- `["convert", "in.docx", "out.pdf", "--strict"]` fails instead of substituting missing glyphs or pictures

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus WordCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 674 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from WordCraft itself by `craftkit sync`; rerun it after updating the app.
