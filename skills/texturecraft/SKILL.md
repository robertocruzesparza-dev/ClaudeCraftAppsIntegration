---
name: texturecraft
description: "Paints and layers PBR textures on 3D meshes in TextureCraft, a Substance Painter-class app, through the CraftKit MCP tools: texture sets, fill and paint layers, smart materials, masks, mesh-map baking, path-traced renders and texture-set exports. Use when the user wants a game asset or prop textured, a mesh (OBJ, FBX, glTF/GLB, USD, STL) painted, mesh maps baked, a turntable render, or base color, roughness, metallic, normal and height maps for a model. Do NOT use for procedural tileable materials without a mesh (materialcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and TextureCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# TextureCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "texturecraft"`.

Substance Painter-style texture painting. A project holds a mesh with one texture set per material; layers (fill, paint, smart materials) stack per texture set; exports write the channel maps.

## Start

`craft_tools {app: "texturecraft"}` once per session.

| Tool | Use |
|---|---|
| `project_new {mesh?, resolution?, template?, name?}` | built-in mesh: `material_ball` (default), `sphere`, `cube`, `rounded_cube`, `cylinder`, `torus`, `plane`, `crate` |
| `mesh_import {path, resolution?}` | new project from a mesh: .glb, .gltf, .fbx, .dae, .usd/.usda/.usdc/.usdz, .abc, .obj, .ply, .stl |
| `command_run {id, params}` · `command_batch` · `command_list {filter}` | layers and everything else |
| `paint_stroke {points, color?, size?, hardness?, roughness?, metallic?, height?}` | paint on the mesh |
| `bake {maps?, resolution?}` · `bake_mesh_add {path}` | mesh maps (from a high-poly mesh too) |
| `material_load {path}` · `material_save {layer, name, path}` · `resource_import {path}` | smart materials and resources |
| `session_inspect` | texture sets, layers, camera, display |
| `viewport_render {width, height, yaw?, pitch?, samples?, bounces?}` | look (path-traced with `samples`) |
| `textures_export {dir, preset?, format?, size?, padding?}` · `project_save {path}` | write |

## Model

- Layers belong to the active texture set. `layer.add.fill {name, color, roughness, metallic}` and `layer.add.paint {name}` return the layer id.
- Paths are **forward-slash and relative to the primary folder** (`textures`, `meshes/crate.glb`). Drive-letter paths are refused.

## Recipe: painted cube render and maps (tested)

```json
{"app":"texturecraft","tool":"project_new","arguments":{"mesh":"rounded_cube","resolution":512}}
{"app":"texturecraft","tool":"command_run","arguments":{"id":"layer.add.fill","params":{"name":"Paint","color":"#B04A2F","roughness":0.4,"metallic":0.0}}}
{"app":"texturecraft","tool":"viewport_render","arguments":{"width":384,"height":384,"yaw":35,"pitch":20}}
{"app":"texturecraft","tool":"textures_export","arguments":{"dir":"textures","format":"png","size":512}}
{"app":"texturecraft","tool":"project_save","arguments":{"path":"cube.tcraft"}}
```

`textures_export` returns the file list (`textures/<mesh>_<set>_baseColor.png`, `_metallic`, `_roughness`, `_height`, `_normal`).

## Gotchas (seen in testing)

- Absolute paths fail with "path rejected (drive, scheme or stream prefix)". Use relative forward-slash paths.
- Bake mesh maps (`bake`) before using smart materials that react to edges and cavities. Without curvature and AO maps they look flat.
- `viewport_render` with `samples` path-traces on the GPU when it can, else the CPU. Keep samples low (16 to 64) while iterating.

## From other apps

A SolidCraft part: `file.export {format: "obj"}` into the primary folder, then `mesh_import {path: "part.obj"}`. MaterialCraft maps: `outputs_export` into the primary folder, then use them on fill layers (see `references/commands.md` for image inputs).

## CLI one-shots

- `["info", "F.tcraft"]` (texture sets, layers, UV report), `["new", "builtin:crate", "out.tcraft", "--sample"]`
- `["bake", "F.tcraft", "--resolution", "2048"]`, `["export", "F.tcraft", "outdir", "--preset", "…"]`, `["render", "F.tcraft", "out.png", "--samples", "64"]`

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus TextureCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 177 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from TextureCraft itself by `craftkit sync`; rerun it after updating the app.
