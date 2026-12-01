---
name: lightcraft
description: "Develops and batch-edits photos in LightCraft, a Lightroom-class raw developer, through the CraftKit MCP tools: exposure, white balance, tone, color, local masks, presets, crops, AI denoise, HDR and panorama merges, and JPEG, PNG, TIFF, WebP, AVIF, JPEG XL, PSD or DNG exports. Use when the user wants raw files processed, photos corrected or graded, one look applied to many photos, brackets or panoramas merged, or photos exported at set sizes. Do NOT use for compositing, text on images or pixel retouching (photocraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and LightCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# LightCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "lightcraft"`.

Lightroom-style non-destructive photo development. Photos live in a library (temporary in CraftKit's headless session unless configured); edits are slider values; exports render the result.

## Start

`craft_tools {app: "lightcraft"}` once per session. LightCraft runs in compact mode: about 17 helper tools, with every one of its 407 commands reachable through `command_run`.

| Tool | Use |
|---|---|
| `import {paths}` | add files or folders; returns photo ids |
| `query_photos {filter?, sort?, limit?}` · `select_photos {ids}` | find and choose |
| `list_controls {section?}` | develop slider ids with ranges (`references/controls.md` has them all) |
| `get_develop {id?}` · `set_develop {id?, values?, settings?}` | read and change sliders |
| `apply_preset {preset, ids?, amount?}` | looks |
| `crop {id?, rect?, angle?}` | normalized 0..1 rect |
| `render_preview {id?, max_side}` · `render_photo {id, path?, size?}` | look |
| `export {id \| ids, path \| dir, format?, longEdge?, quality?, colorSpace?, …}` | write files |
| `command_list {filter}` · `command_run {id, params}` · `command_batch` | everything else |

## Model

- Most editing acts on the **active** photo. Passing `id` to `set_develop`, `crop` or `export` makes that photo active.
- Slider ids look like `wb.temp`, `wb.tint`, `light.exposure`, `light.contrast`, `light.highlights`, `light.shadows`, `light.whites`, `light.blacks`, `color.vibrance`, `color.saturation`. Get the exact ids and ranges from `list_controls`.
- Positions (crop rects, mask points, brush strokes) are normalized 0..1 image coordinates, origin top-left.
- LightCraft has no sandbox flags. Use absolute paths in the primary folder.

## Recipe: brighten and export (tested)

```json
{"app":"lightcraft","tool":"import","arguments":{"paths":["C:/…/primary/photo.jpg"]}}
{"app":"lightcraft","tool":"set_develop","arguments":{"values":{"light.exposure":0.6,"color.saturation":25}}}
{"app":"lightcraft","tool":"render_preview","arguments":{"max_side":480}}
{"app":"lightcraft","tool":"export","arguments":{"path":"C:/…/primary/photo-edit.jpg","longEdge":2048,"quality":90}}
```

Before and after: `render_preview` before the first `set_develop` too, and compare the two.

## Building blocks

- Auto: `command_run develop.auto`, then adjust from there.
- Local masks: `command_run mask.add {kind: subject|sky|background|brush|linear|radial|luminanceRange|colorRange|object, …}`, then `mask.adjust {values: {exposure, contrast, temp, saturation, clarity, dehaze…}}`; `mask.refine` snaps edges.
- Presets: `command_run presets.list`, then `apply_preset {preset, amount}`.
- Batch looks: develop one photo, `command_run develop.copy`, select the others, `develop.paste` (or `develop.sync`); or `apply_preset` with `ids`.
- Export options: `format` (jpg, png, tif, webp, avif, jxl, psd, dng), `longEdge`/`shortEdge`/`width`/`height`/`percent`, `quality`, `colorSpace` (srgb, displayP3, adobeRGB…), `bitDepth`, `sharpen`, `watermark`, `metadata: none`, `removeLocation`.

## Gotchas

- The headless library is temporary: a new session starts empty. To keep a library between sessions, the user sets `apps.lightcraft.extraArgs: ["--library", "D:/Photos/LightCraft"]` in the CraftKit config.
- `render_preview` can take a few seconds on large or raw files. Keep `max_side` small (480 to 800) while iterating.

## CLI one-shots

- `["render", "IN.cr3", "-o", "OUT.jpg", "--set", "light.exposure=0.5", "--size", "2048"]`: develop and export one file without a session
- `["merge", "hdr", "a.dng", "b.dng", "c.dng"]`, `["merge", "panorama", …]`, `["merge", "hdr-batch", "folder"]`: writes `-HDR.dng`/`-Pano.dng` beside the first file (inside the granted folders)
- `["controls", "--json"]`: every develop control

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus LightCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 407 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.
- [references/controls.md](references/controls.md): every develop slider id with its range and default.

These files are generated from LightCraft itself by `craftkit sync`; rerun it after updating the app.
