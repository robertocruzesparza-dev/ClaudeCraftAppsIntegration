---
name: designcraft
description: "Lays out print and digital publications in DesignCraft, an InDesign-class app, through the CraftKit MCP tools: frames, threaded stories, swatches, paragraph and character styles, placed images, data merge, and PDF (with PDF/X checks), EPUB, IDML and HTML exports. Use when the user wants a flyer, brochure, poster with real typography, magazine, newsletter, book, catalog or print-ready PDF. Do NOT use for slide decks (deckcraft), plain documents (wordcraft) or quick social images (photocraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and DesignCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# DesignCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "designcraft"`.

InDesign-style page layout. Frames hold text or graphics; stories thread through text frames; swatches and styles keep a publication consistent. Exports PDF (with PDF/X checks), PNG, EPUB, IDML, HTML, PPTX and text.

## Start

`craft_tools {app: "designcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `new_document {preset?, width?, height?, pages?, facingPages?, margins?, columns?, bleed?, units?, sample?}` | new document (Letter is 612×792 pt) |
| `execute {command, params}` · `batch {commands}` · `list_commands {filter}` | every command |
| `set_story_text {frame \| story, text}` · `get_story` | replace or read a whole story (`\n` = new paragraph) |
| `place_image {path, x?, y?, width?, frame?, spread?}` | put a picture on the page |
| `inspect_document` | pages, items with ids and bounds, stories (with overset), styles |
| `render_page {page, scale}` · `export_png {page, path, scale}` | look and export |
| `save_document {path}` · `open_document {path}` | native files |

## Model

- Points, y down, in spread coordinates. On a single-page spread the page's top-left is (0,0). `render_page` pages are 0-based; `file.exportPdf` `pages` are 1-based.
- Colors are swatches: create one with `swatch.create {name, color}`, then refer to it by name (`object.fill {swatch}`, `type.char {attrs: {fill}}`).
- Text formatting applies to the selected text: put the caret in a story (`frame.create … caret: true`), `edit.selectAll` selects that story's text, then `type.char`.

## Recipe: title and color block (tested)

```json
{"app":"designcraft","tool":"new_document","arguments":{"preset":"Letter","pages":1}}
{"app":"designcraft","tool":"execute","arguments":{"command":"swatch.create","params":{"name":"Brand","color":"#1F3A93"}}}
{"app":"designcraft","tool":"execute","arguments":{"command":"frame.create","params":{"rect":[54,200,558,500],"shape":"rectangle","content":"graphic"}}}
{"app":"designcraft","tool":"execute","arguments":{"command":"object.fill","params":{"swatch":"Brand"}}}
{"app":"designcraft","tool":"execute","arguments":{"command":"frame.create","params":{"rect":[54,54,558,180],"content":"text","text":"CraftKit Quarterly","caret":true}}}
{"app":"designcraft","tool":"execute","arguments":{"command":"edit.selectAll","params":{}}}
{"app":"designcraft","tool":"execute","arguments":{"command":"type.char","params":{"attrs":{"size":48,"fontFamily":"Inter","fontStyle":"Bold","fill":"Brand"}}}}
{"app":"designcraft","tool":"render_page","arguments":{"page":0,"scale":0.6}}
{"app":"designcraft","tool":"execute","arguments":{"command":"file.exportPdf","params":{"path":"C:/…/primary/quarterly.pdf"}}}
```

`frame.create` takes `rect: [x0, y0, x1, y1]` (two corners, not width and height), `content: text|graphic|unassigned`, `shape: rectangle|ellipse|polygon`. It returns the frame `id` and, for text, the `story` id.

## Gotchas (seen in testing)

- A new graphic frame has no fill or stroke and does not show in renders. Fill it right after creating it, while it is selected.
- Text defaults to a small serif. Always set `type.char` (font, size, fill) or apply a paragraph style.
- Missing font styles are substituted with a warning ("Inter Bold (using Inter SemiBold)"). Read the warning and choose an available style.
- `inspect_document` reports overset stories. Fix them by enlarging the frame, threading another frame, or editing the copy. Never leave text overset.

## Command families

`frame.*`, `object.*` (60: fill, stroke, effects, corners), `type.*` (44: char, para), `style.*` (28: paragraph, character, object styles), `swatch.*`, `layout.*` (32: margins, columns, pages, masters), `story.*`, `text.*`, `table.*` (43), `place.*`, `data.*` (data merge), `toc.*`, `footnote.*`, `preflight.*`, `file.export*` (Pdf, Epub, FixedEpub, Html, Idml, Pptx, Text, Batch). Exact params in `references/commands.md`.

## CLI one-shots

- `["validate-pdf", "F.pdf", "--standard", "x4"]` runs the built-in PDF/X checks (fonts, color, transparency)
- `["thumbnail", "F.designcraft", "out.png", "512"]`
- `["run", "--in", "F.designcraft", "--cmd", "…", "--export", "out.pdf"]`

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus DesignCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 570 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from DesignCraft itself by `craftkit sync`; rerun it after updating the app.
