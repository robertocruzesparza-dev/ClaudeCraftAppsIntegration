---
name: solidcraft
description: "Models parametric 3D parts in SolidCraft, a SolidWorks/Fusion-class CAD app, through the CraftKit MCP tools: primitives and sketches, extrude, revolve, fillet, shell, holes, patterns, parameters, measurements, and STL, STEP, OBJ, 3MF, GLB or USD exports. Use when the user wants a 3D-printable part, enclosure, bracket, mount, plate, standoff or other mechanical component, or a part measured, checked against its parameters or exported. Do NOT use for 2D drawings (cadcraft) or painting textures (texturecraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and SolidCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# SolidCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "solidcraft"`.

Feature-based parametric solid modeling. Its MCP server is small on purpose (8 tools) and very instructive: read its server instructions in `craft_tools` and follow them.

## Start

1. `craft_tools {app: "solidcraft"}`.
2. For anything beyond one primitive: `craft_call {app: "solidcraft", tool: "skill_reference", arguments: {skill: "solidcraft-modeling"}}`. It returns command shapes, ids, plane axes, worked examples and the known traps of this version (`file: "SKILL.md"` gives the workflow).
3. `inspect_design {measure: false, sketches: false}` to see what is already there.

| Tool | Use |
|---|---|
| `find_commands {query, detail?, limit?}` | command ids with their parameters |
| `call_command {id, params}` | run one, checked against its schema |
| `batch {commands, verbose?, rollback?, expect?, coalesce_parameters?}` | several steps, all-or-nothing; the reply names the failing step |
| `inspect_design {bodies?, sketches?, timeline?, measure?}` | the design tree |
| `measure {body?, summary?, mode?}` · `body_topology {body, faces?}` | numbers to verify against |
| `pending` | wait for a call that answered `still running:` |

Workflow prompts: `craft_prompt {app: "solidcraft"}` lists `model-part`, `edit-design`, `check-parameters`, `diagnose-feature` and more. Use `model-part` for a new part.

## Model

- Millimetres and degrees in expressions; **Z is up**.
- Expressions keep a design parametric: `"L/2 - 10"` follows parameter `L`; a plain number never does.
- Edge and face picks are world points (`edges: [[x, y, z]]`) that snap to the nearest edge or face and follow it when parameters change.
- Every sketch must end fully constrained (`sketch.solve` reports `dof 0`).

## Recipe: plate with rounded corners (tested)

```json
{"app":"solidcraft","tool":"batch","arguments":{"verbose":false,"commands":[
  {"id":"solid.box","params":{"length":"60","width":"40","height":"10","name":"Plate"}},
  {"id":"solid.fillet","params":{"edges":[[0,0,5],[60,0,5],[60,40,5],[0,40,5]],"radius":"6"}}]}}
{"app":"solidcraft","tool":"measure","arguments":{"summary":true}}
{"app":"solidcraft","tool":"call_command","arguments":{"id":"file.save","params":{"path":"C:/…/primary/plate.sc"}}}
{"app":"solidcraft","tool":"call_command","arguments":{"id":"file.export","params":{"path":"C:/…/primary/plate.stl","format":"stl"}}}
{"tool":"craft_cli","args":{"app":"solidcraft","args":["snapshot","--in","C:/…/primary/plate.sc","--out","C:/…/primary/plate.png","--width","640","--height","480"],"preview":true}}
```

The fillet picks are points on the four vertical corner edges (mid-height, z = 5).

## Build order that works

Work the numbers out first: parameters, expected volume and bounding box after each stage. Then build in a few `batch` calls and name every feature. Plates, blocks, bosses, standoffs and holes are cheapest as primitives with expression fields (`solid.box`, `solid.cylinder`, `solid.hole`, `solid.fillet`, `solid.shell`, patterns, mirror). Sketch only when the profile is not a box or a circle. Fillet outside edges before shelling, add inside features after the shell, then cut holes through the walls.

## Verify

`measure {}` after each stage; compare volume and bounding box with your numbers. `ok: true` alone proves nothing: a cut that leaves the volume unchanged missed, and a join that adds a body did not touch. Hole and boss positions come from `body_topology`. To prove the design follows its parameters, change them in one `batch` with `coalesce_parameters: true`, measure, then set them back the same way before saving. Look at the part with the CLI snapshot.

## Fix, don't rebuild

Change a wrong number with `timeline.edit` or `parameters.change` on its input (`parameters.list {filter: "feature"}` names them). `edit.checkpoint` and `edit.restore_checkpoint` go back exactly.

## Gotchas (seen in testing)

- There is no render tool in the MCP server (`view.render` is not a command). Save a `.sc` and use `craft_cli solidcraft snapshot` with `preview: true`. Options include `--view NAME`, `--section z=27`, `--transparent` and `--body NAME:opacity=0.3`.
- `file.save` refuses mesh extensions. Use `file.export {path, format: stl|step|obj|3mf|glb|usd}` for those.
- A call that answers `still running:` was not cancelled. Don't resend it; call `pending`.

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus SolidCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover. It holds the server's modeling instructions in full.
- [references/commands.md](references/commands.md): all 1012 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs. Covers `run`, `eval`, `snapshot` and `export-snapshot`.

These files are generated from SolidCraft itself by `craftkit sync`; rerun it after updating the app.
