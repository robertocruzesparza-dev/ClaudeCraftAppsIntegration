---
name: figcraft
description: "Designs user interfaces in FigCraft, a Figma-class app, through the CraftKit MCP tools: frames with auto layout, components and variants, styles, variables, prototypes, design audits, and PNG, SVG or PDF exports. Use when the user wants an app screen, web page design, wireframe, mockup, landing page design, dashboard design, design system or component library, a design review, or Figma JSON, .fig, Sketch or Penpot files opened. Do NOT use for writing the front-end code itself or for print layout (designcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and FigCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# FigCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "figcraft"`.

Figma-style interface design: pages hold frames, groups, shapes, text, components and instances, with auto layout, styles, variables, prototyping and comments. Exports PNG, JPG, WebP, SVG and PDF.

## Start

`craft_tools {app: "figcraft"}` once per session; its server instructions are long and worth reading. Ready-made workflows: `craft_prompt {app: "figcraft"}` lists `mobile_screen`, `design_system`, `landing_page`, `design_review`, `prototype_flow`, `fix_comments`, `watch_comments` and `implement_design`. For a full screen or page, get the matching prompt and follow it.

| Tool | Use |
|---|---|
| `create_node {type, name?, x?, y?, width?, height?, parent?, props?, children?, text?}` | any layer, with a whole subtree in one call |
| `set_properties {ids, props}` | change layers (`node.set` keys) |
| `inspect_document {depth?, fields?}` · `get_node {id}` · `design_context` | read the tree back |
| `screenshot {ids?, scale?}` | look at the page or chosen layers |
| `export {format, path, ids?, scale?}` · `export_assets {dir}` | files |
| `run_command {command, params}` · `batch {commands, label?}` · `list_commands {filter}` | every command; batch is one undo step |
| `open_file {path}` · `save_file {path}` | `.figcraft`, Figma JSON, `.fig`, `.sketch`, `.penpot`, SVG, images |
| `compare_design {image}` | compare the build with a reference image |
| `component_mappings` · `sync_mappings` | code connect |

## Model

- Page units (1 unit = 1 px at 100%), x right, **y down**.
- `create_node` and `set_properties` take x/y **relative to the parent** (the page when there is none). `inspect_document` reports parent-relative x/y and `absoluteBounds`.
- Children of an auto-layout frame are placed by the layout: set `layout`, `gap`, `padding`, `mainAlign`, `crossAlign`, `sizingH`, `sizingV` on the parent instead of x/y on the child.
- Colors are `"#RRGGBB"` or `"#RRGGBBAA"`. Commands act on `ids` when given, else on the selection; new layers become the selection.

## Recipe: a card with auto layout (tested)

```json
{"app":"figcraft","tool":"create_node","arguments":{"type":"frame","name":"Card","x":0,"y":0,"width":360,"height":220,
 "props":{"fill":"#FFFFFF","cornerRadius":16,"layout":"vertical","padding":24,"gap":12,"stroke":"#E5E7EB","strokeWeight":1},
 "children":[
  {"type":"text","text":"CraftKit","props":{"fontSize":28,"fontWeight":700,"fill":"#111827"}},
  {"type":"text","text":"Nineteen creative apps, one gateway.","props":{"fontSize":16,"fill":"#4B5563"}},
  {"type":"frame","name":"Button","props":{"fill":"#2E6BE6","cornerRadius":8,"layout":"horizontal","padding":[10,18,10,18]},
   "children":[{"type":"text","text":"Get started","props":{"fontSize":15,"fill":"#FFFFFF","fontWeight":600}}]}]}}
{"app":"figcraft","tool":"screenshot","arguments":{"scale":1}}
{"app":"figcraft","tool":"export","arguments":{"format":"png","path":"C:/…/primary/card.png","scale":2}}
```

## Components, not copies

Repeated UI (buttons, inputs, cards, list rows, tab bars, icons) becomes a component: build it once, `component.create`, then place copies with `instance.create {component, parent?, x?, y?}`. States and sizes are variants of one set: name the mains `State=Default`, `State=Hover` and run `component.combineVariants`. What changes per copy is a component property (`component.addProperty {id, name, type: text|boolean|instanceSwap, layer}`), set on copies with `instance.setProperties`.

## Review before you hand over

`run_command design.audit {scope}` reports spacing, radii, type, color, contrast, copy and naming findings with severities; `design.fix` repairs the fixable ones in one undo step; `design.configure {preset, grid, radii, brand}` sets the file's design system; `design.assert {failOn, minScore}` is a read-only gate. Run the audit, fix, take a screenshot, and read it.

## Gotchas

- For wrapping text inside an auto-layout frame, give the frame a width and set the text's `sizingH: "fill"`. Then check the screenshot for clipped lines.
- `wait_for_changes {after, timeoutMs}` waits for comments or edits from a person. It only makes sense in live mode, where someone else is editing too.
- Verify with data as well as pictures: `get_node` shows sizes, fills, layout and instance overrides that a small screenshot can hide.

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus FigCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover. `create_node` and `set_properties` list every prop key.
- [references/commands.md](references/commands.md): all 670 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. Families: `component.*`, `instance.*`, `variable.*`, `style.*`, `proto.*`, `comment.*`, `design.*`, `export.*`.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs. Covers `export`, `convert`, `render` and `info`.

These files are generated from FigCraft itself by `craftkit sync`; rerun it after updating the app.
