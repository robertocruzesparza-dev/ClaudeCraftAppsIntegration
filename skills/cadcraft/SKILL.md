---
name: cadcraft
description: "Drafts 2D technical drawings in CADCraft, an AutoCAD-class app, through the CraftKit MCP tools, using AutoCAD-style command lines and JSON commands. Use when the user wants a floor plan, site plan, schematic, mechanical outline, laser-cut or CNC profile, dimensions, hatches, blocks or layers, or needs DXF, DWG, DWT, SVG, PNG or PDF drawings read, converted or plotted. Do NOT use for parametric 3D parts (solidcraft) or decorative vector art (vectorcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and CADCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# CADCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "cadcraft"`.

AutoCAD-style drafting with a real command line. The fastest way to draw is AutoCAD syntax typed into `command_line`; every command is also available as JSON through `execute`.

## Start

`craft_tools {app: "cadcraft"}` once per session.

| Tool | Use |
|---|---|
| `new_drawing {metric?}` · `open {path}` | start |
| `command_line {text}` | AutoCAD-style input: `line 0,0 10,0 10,5 c`, `circle 5,2.5 1`, `rectang 0,0 4,3`, `zoom e` |
| `script {text}` | several command lines, like an AutoCAD .scr script |
| `execute {command, params}` · `list_commands {filter}` | JSON commands |
| `inspect_drawing {entities?, limit?}` · `query_entities {type?, layer?, window?, selected?}` · `find_text` | read back |
| `render {width, height, fit?, background?, window?, path?}` | look |
| `save {path}` | `.dxf`/`.dwg`; a `.svg`, `.png` or `.pdf` path exports instead |
| `cancel` | Escape |

## Model

- Drawing units, **y up** (unlike every other Craft app). With `metric: true`, think millimetres.
- Points are `x,y` (or `x,y,z`); `@dx,dy` is relative and `@len<angle` is polar, as in AutoCAD.
- A command line that leaves a command waiting for input (such as `line` with no closing `c`) ends when you send a trailing space or Enter. Make each `command_line` call one complete command.

## Recipe: room outline (tested)

```json
{"app":"cadcraft","tool":"new_drawing","arguments":{"metric":true}}
{"app":"cadcraft","tool":"command_line","arguments":{"text":"rectang 0,0 4000,3000"}}
{"app":"cadcraft","tool":"command_line","arguments":{"text":"line 0,1500 2500,1500 "}}
{"app":"cadcraft","tool":"command_line","arguments":{"text":"circle 3200,2200 300"}}
{"app":"cadcraft","tool":"command_line","arguments":{"text":"zoom e"}}
{"app":"cadcraft","tool":"render","arguments":{"width":600,"height":450,"fit":true}}
{"app":"cadcraft","tool":"save","arguments":{"path":"C:/…/primary/plan.dxf"}}
{"app":"cadcraft","tool":"save","arguments":{"path":"C:/…/primary/plan.pdf"}}
```

## Useful command lines

`line`, `pline`, `rectang`, `circle`, `arc`, `ellipse`, `polygon`, `offset`, `trim`, `extend`, `fillet`, `chamfer`, `move`, `copy`, `rotate`, `mirror`, `array`, `hatch`, `dimlinear`, `dimaligned`, `dimradius`, `text`/`mtext`, `layer` (new, set, color), `block`/`insert`, `zoom e`. Aliases work too (`l`, `c`, `rec`, `o`, `tr`). The JSON catalog with aliases is `references/commands.md`.

Put things on layers so plots can style them: `execute layer.new {…}`, `layer.set`, `layer.current` (params in `references/commands.md`). Dimension the key sizes: `execute dimlinear {p1, p2, at}`. JSON forms take exact values where a command line would wait for picks: `offset {handle, distance, side}`, `hatch {points, pattern: "ANSI31"}`, `mtext {at, text, height}`.

## Gotchas

- `render` uses a dark model-space background by default. Pass `background` (for example `"#FFFFFF"`) for a print look.
- CADCraft reads and writes only in the primary folder (one sandbox folder).
- Verify geometry with numbers, not only pictures: `query_entities` returns coordinates, lengths and radii.

## CLI one-shots

- `["convert", "in.dwg", "out.pdf"]`, `["convert", "in.dxf", "out.svg"]`, `["convert", "in.dxf", "out.png"]`
- `["info", "F.dwg"]`: summary as JSON
- `["run", …]`: open drawings, run scripts and commands, save or export, all in one go (see `references/cli.md`)

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus CADCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 483 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Entries list command aliases too.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from CADCraft itself by `craftkit sync`; rerun it after updating the app.
