---
name: vectorcraft
description: "Creates and edits vector artwork in VectorCraft, an Illustrator-class app, through the CraftKit MCP tools: shapes, paths, pathfinder, gradients, swatches, symbols, type, effects, image trace, graphs, artboards, and SVG, AI, EPS, PDF, PSD or PNG exports. Use when the user wants a logo, icon or icon set, badge, illustration, poster art, infographic, vector chart, recolored artwork, or files in SVG, AI or EPS. Do NOT use for photo editing (photocraft) or UI screens built from components (figcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and VectorCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# VectorCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "vectorcraft"`.

Illustrator-style vector illustration. Opens and writes `.vectorcraft`, `.ai`, `.ait`, EPS, PDF, SVG and PSD; exports PNG and JPEG at any scale. 1,641 engine commands; about 30 convenience tools.

## Start

`craft_tools {app: "vectorcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `command_run {id: "file.new", params: {width, height}}` | new document with one artboard (default 612×792) |
| `draw_shape {shape, …, fill?, stroke?, strokeWidth?}` | rectangle (`x, y, width, height, radius?`), ellipse (`x, y, width, height`), star (`cx, cy, radius1, radius2, points`), polygon (`cx, cy, radius, sides`), line (`x1, y1, x2, y2`) |
| `draw_path {d \| points, closed?, fill?, stroke?}` | any path from SVG path data or points |
| `add_text {text, x, y, size?, font?, color?, justify?, width?, height?, path?}` | point text (y is the baseline), area text with width/height, or text on a path |
| `set_paint {ids?, fill?, stroke?, strokeWidth?}` · `transform {ids?, dx, dy, rotate, scale, reflect, copy}` | restyle and move |
| `pathfinder {operation, ids?}` · `apply_effect {effect, params, ids?}` · `create_graph {type, …}` · `text_wrap` | build and decorate |
| `doc_inspect {depth?, ids?}` · `render_preview {max_side?, artboard?}` | read back and look |
| `export {path, scale?, artboard?, outlineText?}` · `save_file {path}` · `open_file {path}` | files by extension |
| `command_list {filter}` · `command_run {id, params}` · `command_batch {steps}` | everything else |

Prompts with ready-made workflows: `craft_prompt {app: "vectorcraft"}` lists `poster`, `icon-set`, `recolor`, `trace-and-style`, `export-set`, `check-spelling`, `variables-bind`, `path-tools`. Get one with `craft_prompt {app, name}` and follow it.

## Model

- Points, y down, origin at the first artboard's top-left.
- New objects become the selection; most commands act on the selection or on explicit `ids`.
- Colors are `"#RRGGBB"`; `"none"` removes a fill or stroke.
- Resources read one thing at a time: `vectorcraft://object/{id}`, `vectorcraft://command/{id}`, `vectorcraft://effect/{id}`, `vectorcraft://swatch/{name}`.

## Recipe: a badge logo (tested)

```json
{"app":"vectorcraft","tool":"command_run","arguments":{"id":"file.new","params":{"width":512,"height":512}}}
{"app":"vectorcraft","tool":"draw_shape","arguments":{"shape":"ellipse","x":56,"y":56,"width":400,"height":400,"fill":"#1F3A93","stroke":"none"}}
{"app":"vectorcraft","tool":"draw_shape","arguments":{"shape":"star","cx":256,"cy":230,"radius1":120,"radius2":55,"points":5,"fill":"#F5C518","stroke":"#FFFFFF","strokeWidth":6}}
{"app":"vectorcraft","tool":"add_text","arguments":{"text":"CRAFT","x":256,"y":420,"size":64,"font":"Inter","color":"#FFFFFF","justify":"center"}}
{"app":"vectorcraft","tool":"render_preview","arguments":{"max_side":512}}
{"app":"vectorcraft","tool":"export","arguments":{"path":"C:/…/primary/badge.svg"}}
{"app":"vectorcraft","tool":"export","arguments":{"path":"C:/…/primary/badge@2x.png","scale":2}}
{"app":"vectorcraft","tool":"save_file","arguments":{"path":"C:/…/primary/badge.vectorcraft"}}
```

## Gotchas

- `add_text` y is the baseline, and `justify: "center"` centers on x.
- For logos meant to travel, `export {outlineText: true}` writes SVG text as paths so it renders without the font.
- `render_preview` shows the artboard. Art outside it is cut off in exports too, so check bounds in `doc_inspect`.
- Icon sets: one artboard per icon (`artboard.*` commands), then `export` with `range` or the `export-set` prompt.

## Good vector work

Build from a few clean primitives, combine them with `pathfinder` (unite, minus front, intersect), keep stroke widths consistent, and limit the palette to two or three colors plus neutrals. Check the logo small: export a 32 px PNG and look at it.

## CLI one-shots

- `["convert", "in.ai", "out.svg"]`, `["convert", "in.svg", "out.png", "--ppi", "300"]`, `["convert", "in.eps", "out.pdf"]`
- `["info", "file.ai"]` reports import warnings, artboards, objects and fonts
- `["thumbnail", "--size", "256", "in.ai", "out.png"]`

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus VectorCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 1641 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Search it for `artboard`, `gradient`, `symbol`, `trace`, `blend`, `envelope` or `swatch`.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from VectorCraft itself by `craftkit sync`; rerun it after updating the app.
