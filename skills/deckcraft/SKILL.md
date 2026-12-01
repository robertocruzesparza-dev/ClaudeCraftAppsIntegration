---
name: deckcraft
description: "Builds and edits slide decks in DeckCraft, a PowerPoint-class app, through the CraftKit MCP tools: themes, layouts, text, shapes, pictures, tables, native charts, transitions, and PPTX or PDF exports. Use when the user wants a presentation, pitch deck, lesson or briefing slides, a slide-by-slide report, a PPTX file, slide images or a deck PDF. Do NOT use for print layouts with threaded text (designcraft) or long-form documents (wordcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and DeckCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# DeckCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "deckcraft"`.

PowerPoint-style presentations. Saves `.deckcraft` and `.pptx`; exports PDF and PNG. Every action is a command; convenience tools cover the common flow.

## Start

`craft_tools {app: "deckcraft"}` once per session. The tools you will use most:

| Tool | Use |
|---|---|
| `new_presentation {theme?, blank?}` | new deck; makes one title slide unless `blank: true` |
| `add_slide {layout, title?, body?}` | insert after the current slide; body has one paragraph per line, leading tabs indent |
| `add_text_box {x, y, w, h, text, size?, color?, align?}` · `add_shape {preset, x, y, w, h, fill?, line?, text?}` | free content |
| `insert_picture {path, x?, y?, w?, h?}` · `insert_table {rows, cols, data?}` · `insert_chart {type, categories, series, title?, x, y, w, h}` | media and data |
| `inspect_slide {index?}` · `inspect_document` | ids, boxes, text, placeholders |
| `set_text {id, text}` · `select {ids}` · `go_to_slide {index}` | edit what exists |
| `render_slide {slide?, scale?}` | look at it |
| `save_presentation {path}` · `export {path, format?, …}` | `.pptx`/`.deckcraft`; PDF, PNG |
| `run_command {command, params}` · `batch {commands}` · `list_commands {filter}` | every other command |

## Model

- Points, y down. The default 16:9 slide is 960×540.
- Shape ids are looked up on the current slide. A new shape becomes the selection. `format.*` commands act on the selection; `shape.fill`, `shape.line` and other commands with an `ids` param act on those ids.
- Themes: DeckCraft, Harbor, Ember, Meadow, Nocturne, Paper, Coral Reef, Slate. Starter templates come from `run_command file.templates`; open one with `file.new {template}`.
- Layouts: `title`, `titleAndContent`, `sectionHeader`, `twoContent`, `comparison`, `titleOnly`, `blank`, `contentWithCaption`, `pictureWithCaption`.
- Slide indexes are 0-based everywhere (`render_slide`, `go_to_slide`, CLI `--slide`).

## Recipe: a deck with a chart (tested)

```json
{"app":"deckcraft","tool":"new_presentation","arguments":{"theme":"Nocturne"}}
```
The first slide already exists. Fill its placeholders: `inspect_slide {index: 0}` gives their ids, then `set_text {id, text}` for each. Then:
```json
{"app":"deckcraft","tool":"add_slide","arguments":{"layout":"titleAndContent","title":"Why","body":"One gateway\nNineteen apps\nZero dependencies"}}
{"app":"deckcraft","tool":"insert_chart","arguments":{"type":"column","title":"Tools","categories":["Direct","Gateway"],"series":[{"name":"Tools","values":[400,9]}],"x":500,"y":150,"w":400,"h":300}}
{"app":"deckcraft","tool":"render_slide","arguments":{"slide":1,"scale":0.6}}
{"app":"deckcraft","tool":"save_presentation","arguments":{"path":"C:/…/primary/deck.pptx"}}
{"app":"deckcraft","tool":"export","arguments":{"path":"C:/…/primary/deck.pdf"}}
```

## Gotchas (seen in testing)

- `new_presentation` starts with one title slide. If you then `add_slide` a title slide too, the deck opens on an empty slide. Fill slide 0 or create with `blank: true`.
- The `titleAndContent` body placeholder spans almost the whole slide (about x 60–900, y 144–487). Side content added on top overlaps the bullets. Use `twoContent`, or shrink the placeholder first: `run_command {command: "shape.setBounds", params: {x, y, w, h, ids: [placeholderId]}}` with the id from `inspect_slide`.
- After building, always `render_slide` every slide you touched and read it: text overflow and overlaps show only in the picture.
- In live mode the window opens on its Home screen with no deck: call `new_presentation` or `open_presentation` first.

## Good decks

One idea per slide, a title that states the point, at most 3 to 5 bullets of a few words each. Pick one theme and stay with its colors. Charts come from real numbers (read them from GridCraft or the user's data). Use `sectionHeader` slides to separate parts. Check contrast on dark themes.

## CLI one-shots

- `craft_cli {app: "deckcraft", args: ["convert", "in.pptx", "out.pdf"]}`
- `["render", "deck.pptx", "--all", "slides"]` writes slide-01.png… into a folder
- `["describe", "<command>"]` explains one command's params

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus DeckCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 331 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Search it for `transition`, `animation`, `notes`, `master` or `theme`.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from DeckCraft itself by `craftkit sync`; rerun it after updating the app.
