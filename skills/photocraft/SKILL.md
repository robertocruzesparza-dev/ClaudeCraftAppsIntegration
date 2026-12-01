---
name: photocraft
description: "Creates and edits raster images in PhotoCraft, a Photoshop-class app, through the CraftKit MCP tools: layers, masks, selections, fill and adjustment layers, filters, type, layer styles, smart objects, actions and batch processing, with real PSD files and PNG, JPEG, WebP, TIFF or EXR exports. Use when the user wants a banner, thumbnail, social graphic, photo composite, retouch, background removal, text on an image or a layered PSD. Do NOT use for logos and icons that must scale (vectorcraft) or raw photo development (lightcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and PhotoCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# PhotoCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "photocraft"`.

Photoshop-style layered image editing that reads and writes real PSD files. 1,009 engine commands with full parameter docs; the MCP tools wrap documents and commands.

## Start

`craft_tools {app: "photocraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `doc_new {width, height, name?, background?, mode?, depth?}` · `doc_open {path}` | start; returns the document index |
| `command_run {id, params}` · `command_batch {steps}` | every edit (one history step each) |
| `command_list {filter}` | find command ids with their parameter docs |
| `doc_place {path, scale?, center?, fit?}` | place an image as a new layer |
| `doc_inspect` | layers, ids, bounds, history, selection |
| `render_preview {max_side}` | flattened look |
| `doc_save {path}` | `.psd`/`.pcraft` keep layers |
| `doc_export {path, quality?}` | flattened PNG/JPEG/WebP/TIFF |
| `doc_export_layers {dir}` | one file per layer |

## Model

- Pixels, y down. Each command is one undo step.
- Commands act on the active layer unless they take `layer`.
- Type (`type.create`) is placed by its baseline: `{x, y}` is where the first line sits.
- Fill and adjustment layers keep edits non-destructive: prefer `layer.newFillLayer.*` and `layer.newAdjustmentLayer.*` over painting pixels.

## Recipe: social banner (tested)

```json
{"app":"photocraft","tool":"doc_new","arguments":{"width":1200,"height":630,"name":"banner"}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"layer.newFillLayer.gradient","params":{"from":"#0F2027","to":"#2C5364","angle":135,"style":"linear"}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"layer.new.layer","params":{"name":"glow"}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"select.rect","params":{"x":700,"y":120,"width":400,"height":400,"ellipse":true,"feather":40}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"edit.fill","params":{"contents":"color","color":"#F5C518"}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"select.deselect","params":{}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"filter.blur.gaussianBlur","params":{"radius":30}}}
{"app":"photocraft","tool":"command_run","arguments":{"id":"type.create","params":{"x":80,"y":340,"text":"CraftKit","font":"Inter","size":120,"color":"#FFFFFF"}}}
{"app":"photocraft","tool":"render_preview","arguments":{"max_side":800}}
{"app":"photocraft","tool":"doc_save","arguments":{"path":"C:/…/primary/banner.psd"}}
{"app":"photocraft","tool":"doc_export","arguments":{"path":"C:/…/primary/banner.png"}}
```

Useful command families (search `references/commands.md`): `select.*` (rect, ellipse via `ellipse: true`, `select.subject`, `select.sky`, `select.colorRange`, `select.focusArea`), `edit.fill`/`edit.stroke`, `layer.new.*`, `layer.newFillLayer.*`, `layer.newAdjustmentLayer.*` (curves, levels, hueSaturation, colorBalance, gradientMap, colorLookup), `layer.layerStyle.*` (dropShadow, stroke, outerGlow, colorOverlay, gradientOverlay), `filter.*` (124: blur, noise, sharpen, distort, render), `type.*`, `image.imageSize`/`image.canvasSize`/`image.crop`/`image.trim`, `file.automate.batch` and `actions.*`.

## Gotchas

- `doc_export` flattens: the result warns that layers, masks and blend modes are not kept. Save a `.psd` too when the user may edit later.
- Filters need pixels: run them on a pixel layer, not on a fill or adjustment layer.
- `select.rect` has no separate ellipse command: pass `"ellipse": true`.
- Large files (big PSDs, huge canvases) can need `approve_high_memory: true` on `doc_open`/`doc_place`. Ask before passing it.

## CLI one-shots

- `["convert", "in.psd", "out.png"]`, `["info", "file.psd"]` (layer tree as JSON)
- `["batch", …]` and `["droplet", …]` apply an action list to a whole folder: see `references/cli.md`

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus PhotoCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 1009 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Each entry has exact parameter names, ranges and defaults.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from PhotoCraft itself by `craftkit sync`; rerun it after updating the app.
