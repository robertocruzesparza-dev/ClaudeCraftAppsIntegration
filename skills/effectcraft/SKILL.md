---
name: effectcraft
description: "Creates motion graphics and visual effects in EffectCraft, an After Effects-class app, through the CraftKit MCP tools: compositions, layers, keyframes, expressions, effects, masks, 3D layers, and MP4, ProRes, WebM, GIF or image-sequence renders. Use when the user wants an animated title, lower third, kinetic typography, logo reveal, intro or outro, animated background or a rendered motion clip. Do NOT use for cutting footage together (filmcraft) or drawn 2D character animation (anicraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and EffectCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# EffectCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "effectcraft"`.

After Effects-style compositing. A project holds compositions; a composition holds layers; every layer property can be keyframed or driven by an expression. Renders H.264, HEVC, AV1, ProRes, WebM, PNG/JPEG/TIFF/EXR/TGA sequences, GIF and audio.

## Start

`craft_tools {app: "effectcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `command_run {id, params}` · `command_batch {steps}` · `command_list {filter}` · `describe_command {id}` | every engine command |
| `get_project` · `get_comp {comp?}` · `get_layer {layer, comp?, flat?}` · `doc_inspect` | read state; each property node carries its `path` |
| `get_property` · `set_property {layer, path, value, time?, expression?}` | one property, static or at a time |
| `add_keyframe {layer, path, keys: [{time, value}], interpolation?}` | animate a property |
| `add_effect {layer, effect, values?}` · `list_effects {filter}` · `list_fonts {query}` | effects and fonts |
| `render_preview {times: [..], max_side?, comp?}` | contact sheet of several moments |
| `save_project {path}` · `open_project {path \| new \| demo}` | `.ecproj` |
| `undo` · `redo` · `history` | |

## Model

- Times are seconds. Property paths look like `transform/position`, `transform/scale`, `transform/opacity`, `transform/rotation`, `effects/#1/blurriness`.
- `layer` accepts an id, `#n` (index) or the layer name. `comp` accepts an id or name; omit it for the active comp.
- Scale is in percent and takes `[x, y]`. Position takes `[x, y]` in comp pixels. Opacity runs 0–100.
- New layers return their id. `layer.newText` names the layer after its text unless you pass `name`.

## Recipe: fade-and-grow title, rendered to MP4 (tested)

```json
{"app":"effectcraft","tool":"command_run","arguments":{"id":"comp.new","params":{"name":"Title","width":1280,"height":720,"frameRate":30,"duration":3,"background":"#101820"}}}
{"app":"effectcraft","tool":"command_run","arguments":{"id":"layer.newText","params":{"text":"CraftKit","position":[640,360],"size":140,"fill":"#F5C518"}}}
{"app":"effectcraft","tool":"add_keyframe","arguments":{"layer":"CraftKit","path":"transform/opacity","keys":[{"time":0,"value":0},{"time":1,"value":100}]}}
{"app":"effectcraft","tool":"add_keyframe","arguments":{"layer":"CraftKit","path":"transform/scale","keys":[{"time":0,"value":[80,80]},{"time":1.5,"value":[100,100]}]}}
{"app":"effectcraft","tool":"add_effect","arguments":{"layer":"CraftKit","effect":"Drop Shadow"}}
{"app":"effectcraft","tool":"render_preview","arguments":{"times":[0.3,1.0,2.0],"max_side":480}}
{"app":"effectcraft","tool":"save_project","arguments":{"path":"C:/…/primary/title.ecproj"}}
{"tool":"craft_cli","args":{"app":"effectcraft","args":["render","--project","C:/…/primary/title.ecproj","--comp","Title","--out","C:/…/primary/title.mp4","--format","h264"],"timeoutSec":900}}
```

Check the MP4 with `craft_cli {app: "filmcraft", args: ["probe", "C:/…/title.mp4"]}` (codec, size, frame rate, duration).

## Building blocks

- Layers: `layer.newText {text, position, size, fill, font?, box?}`, `layer.newSolid {color, width?, height?}`, `layer.newShape {kind: rect|rounded|ellipse|star|polygon, size, fill, stroke, position}`, `layer.newNull`, camera and light layers. Footage: `file.import {paths}` puts files in the project, `layer.addItem {item, time?}` puts one in the comp.
- Easing: `add_keyframe {interpolation}`, or `keys.easyEase` / `keys.easyEaseIn` / `keys.easyEaseOut` on selected keys. `anim.builtinPresets` lists ready-made motion; `anim.applyBuiltinPreset` applies one.
- Effects: `add_effect {effect: "Gaussian Blur" | "Drop Shadow" | "Glow" | …}`, then `set_property` on `effects/#n/<param>`. `list_effects {filter}` names them.
- Text animators, masks (`mask.*`), track mattes (`layer.setTrackMatte`), parenting, 3D layers (`layer.setSwitch {switch: "threeD"}`), cameras (`camera.*`), motion tracking (`track.*`), roto (`roto.*`), puppet pins (`puppet.*`).
- Expressions: `set_property {layer, path, expression: "wiggle(2, 20)"}`.
- Templates: `render --template T.ectemplate --values V.json` renders one filled-in instance from the CLI.

## Gotchas (seen in testing)

- `save_project` needs an **absolute** path. A relative path is refused with "give an absolute path".
- `run_script` (After Effects-style JavaScript) is refused while the server is confined to folders, which is how CraftKit runs it. Use commands instead, or the CLI's `script` subcommand when the user asks for JSX.
- `render_preview` returns one image per requested time in a grid. Ask for the start, middle and end of each move.
- The headless server runs with `--autosave`, so unsaved work survives a crash of the app.

## Rendering

- From the CLI (most reliable): `render --project F.ecproj --comp NAME --out F.mp4 --format h264|hevc|av1|prores|webm|png|gif|wav [--start S --end S] [--resolution half] [--quality draft]`. Raise `timeoutSec` for long comps.
- One still: `render-frame --project F.ecproj --comp NAME --time 1.5 --out f.png`.
- Render queue commands (`renderQueue.add {comp, format, output}`) exist for queued multi-output jobs.

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus EffectCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 766 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from EffectCraft itself by `craftkit sync`; rerun it after updating the app.
