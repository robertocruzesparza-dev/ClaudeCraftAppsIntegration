---
name: materialcraft
description: "Builds procedural PBR materials in MaterialCraft, a Substance Designer-class node editor, through the CraftKit MCP tools: node graphs, generators and filters, PBR outputs, .sbs packages, map exports and 3D previews without a GPU. Use when the user wants a tileable texture, a procedural material, base color, normal, roughness, metallic, height or AO maps, or a material preview on a sphere or material ball. Do NOT use for painting textures onto a specific mesh (texturecraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and MaterialCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# MaterialCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "materialcraft"`.

Substance Designer-style node graphs. A package (`.sbs`) holds graphs; a graph wires nodes from a library into outputs; cooking evaluates it; exports write the maps.

## Start

`craft_tools {app: "materialcraft"}` once per session.

| Tool | Use |
|---|---|
| `graph_new {template?, size?, name?}` | templates: `empty`, `pbr` (six material outputs), `atomics` |
| `library_list {category?, filter?}` | node definitions, ports and parameters |
| `node_add {def, at?, connectFrom?, params?}` · `node_connect {from, to, fromPort?, toPort?}` · `node_param {id, param, value}` | build the graph |
| `bitmap_import {path}` | bring in an image as a node source |
| `session_inspect` | documents, graphs, nodes, cook time |
| `view_render {scene?, width?, height?, view?, node?, yaw?, pitch?, tiling?, hq?}` | look: `scene` is `sphere`, `cube`, `rounded_cube`, `cylinder`, `plane`, `torus` or `material_ball`; `view: "2d"` shows one node |
| `outputs_export {dir, format?, size?, depth?, outputs?}` · `material_export {path}` | maps |
| `package_save {path}` · `package_open {path}` | `.sbs` |
| `command_run` · `command_batch` · `command_list` | everything else |

## Model

- Node params take numbers, `[x, y]`, `"#rrggbb"` or enum indices.
- Paths are **forward-slash and relative to the primary folder**. Drive-letter paths are refused.
- A fresh session already holds a sample document (`Atomic sample`). `graph_new` adds your graph to it and opens it.

## Recipe: PBR graph, preview and maps (tested)

```json
{"app":"materialcraft","tool":"graph_new","arguments":{"template":"pbr","size":512}}
{"app":"materialcraft","tool":"library_list","arguments":{"filter":"noise"}}
{"app":"materialcraft","tool":"view_render","arguments":{"scene":"sphere","width":384,"height":384}}
{"app":"materialcraft","tool":"outputs_export","arguments":{"dir":"material","format":"png","size":512}}
{"app":"materialcraft","tool":"package_save","arguments":{"path":"material/my-material.sbs"}}
```

A bare `pbr` graph renders plain white. Add generators (`library_list {filter: "noise"}` or `"pattern"`), run them through `levels`, `blend` and `gradient_map` for color, `normal` for the normal output, then wire them into the outputs with `node_connect`. Use `view_render {view: "2d", node}` to check each node as you go.

## Atomic nodes

`uniform`, `bitmap`, `svg`, `text`, `blend`, `blur`, `directional_blur`, `warp`, `directional_warp`, `levels`, `curve`, `hsl`, `gradient_map`, `gradient_dynamic`, `grayscale_conversion`, `channels_shuffle`, `normal`, `emboss`, `sharpen`, `distance`, `transformation`, `fx_map`, `pixel_processor`, `value_processor`, plus graph items `input_color`, `input_grayscale`, `input_value`, `output`, `dot`. The full library, with generators and filters, comes from `library_list`.

## Gotchas (seen in testing)

- `outputs_export {dir: "C:/…"}` fails with "path rejected (drive, scheme or stream prefix)". Use relative paths.
- Keep graphs at 512 while iterating, then export at 2048 or 4096 with `size`.

## CLI one-shots

- `["render", "F.sbs", "out.png", "--view", "3d", "--scene", "material_ball", "--hq"]`
- `["export", "F.sbs", "outdir", "--format", "png", "--size", "2048"]`
- `["new", "pbr", "out.sbs", "--size", "1024"]`, `["info", "F.sbs"]`, `["cook", "F.sbs"]` (timings and errors per node)

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus MaterialCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 119 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.
- [references/nodes.md](references/nodes.md): the atomic node library with ports and parameters.

These files are generated from MaterialCraft itself by `craftkit sync`; rerun it after updating the app.
