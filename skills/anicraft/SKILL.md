---
name: anicraft
description: "Makes 2D vector animation in AniCraft, an Adobe Animate-class app, through the CraftKit MCP tools: drawings, symbols, keyframes, classic and shape tweens, easing, and GIF, APNG, WebP, Lottie, sprite sheet, PNG sequence or MP4/WebM exports. Use when the user wants an animated GIF, a tweened or frame-by-frame animation, a bouncing or moving object, a character or logo animation, a sprite sheet or Lottie file, or to open a Flash .fla or .xfl file. Do NOT use for designed motion titles and effects (effectcraft) or for editing footage (filmcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and AniCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# AniCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "anicraft"`.

Animate-style 2D vector animation: stage, layers, keyframes, classic and shape tweens with easing, symbols, onion skinning, bones, cameras. Five MCP tools reach all 406 commands.

## Start

`craft_tools {app: "anicraft"}` once per session.

| Tool | Use |
|---|---|
| `anicraft_commands {filter}` | find commands (`"tween"`, `"export"`, `"keyframe"`) |
| `anicraft_run {command, params}` | run one |
| `anicraft_run_script {steps: [{command, params}]}` | several in order; stops at the first error (steps use `command`, not the CLI's `cmd`) |
| `anicraft_document` | stage size, fps, scenes, layers, keyframes, library, playhead, selection |
| `anicraft_render {frame, scale}` | a frame as PNG, exactly as exported |

## Model

- Frames are **0-based** in params and results (the CLI's `--frame` flags are 1-based).
- Commands act on the current scene, layer, frame and selection (`anicraft_document` shows them). New drawings become the selection.
- Tweens animate a **symbol instance** between two keyframes: draw, convert to a symbol, add the end keyframe, move the instance there, then create the tween on the start keyframe.
- Commands that would lose work or replace a file refuse until params include `"confirm": true`; ask first.

## Recipe: an eased slide across the stage (tested)

```json
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"file.new","params":{"width":480,"height":270,"fps":24}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"draw.ellipse","params":{"x":20,"y":100,"w":70,"h":70,"fill":"#E74C3C"}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"modify.convert_to_symbol","params":{"name":"Ball"}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"timeline.insert_keyframe","params":{"frame":23}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"element.set_transform","params":{"x":390,"y":100}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"timeline.create_tween","params":{"frame":0,"easing":"QuadInOut"}}}
{"app":"anicraft","tool":"anicraft_render","arguments":{"frame":12,"scale":1}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"file.export_gif","params":{"path":"C:/…/primary/ball.gif","scale":1}}}
{"app":"anicraft","tool":"anicraft_run","arguments":{"command":"file.save","params":{"path":"C:/…/primary/ball.anicraft"}}}
```

Render two or three frames across the tween (start, middle, end) to check motion before exporting.

## Building blocks

- Drawing: `draw.rect {x, y, w, h, radius?, fill?, stroke?}`, `draw.ellipse`, `draw.star {cx, cy, outer, shape: star|polygon, sides}`, `draw.line {x0, y0, x1, y1}`, pen and pencil paths, `text.*`.
- Timeline: `timeline.insert_keyframe {frame}` (F6), `timeline.insert_frame {frame, count}` (F5, extends a hold), blank keyframes, `layer.new {name}`, layer folders, guide and mask layers.
- Tweens: `timeline.create_tween {frame, easing}` (classic), `timeline.create_shape_tween` (morph between two drawings), `timeline.set_easing {easing: "Linear" … "ElasticInOut" | {classic: -100..100} | {bezier: [x1, y1, x2, y2]}}`, `tween.add_hint` for shape tweens, `motion.*` for motion paths.
- Instances: `element.set_transform {x, y, sx, sy, rotation}`, `element.set_alpha`, `element.set_color_effect`, `element.set_filters` (blur, drop shadow, glow, bevel) on movie clips, `element.set_loop`.
- Squash and stretch: keyframe `sx`/`sy` on the impact frame and ease into it.

## Exports

`file.export_gif {path, from?, to?, scale?, loop?}`, `file.export_apng`, `file.export_webp`, `file.export_png {path, frame}`, `file.export_png_sequence {dir}`, `file.export_svg`/`_svg_sequence`, `file.export_sprite_sheet {path, columns?, padding?}` (writes a JSON frame map beside it), `file.export_lottie {path}`, `file.export_html`, `file.export_video {path: .mp4|.webm}`. Video needs ffmpeg on the PATH or `ANICRAFT_FFMPEG`; if it is missing, export a PNG sequence and assemble it in FilmCraft.

## CLI one-shots

- `["gif", "F.anicraft", "--out", "F.gif", "--scale", "0.5"]`, `["render", "F.anicraft", "--frame", "12", "--out", "f.png"]`, `["render-seq", "F.anicraft", "--out-dir", "frames"]`
- `["info", "F.fla"]` reads Animate documents; `["formats"]` lists every export format

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus AniCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 406 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.
- [references/formats.md](references/formats.md): every export format and the command that writes it.

These files are generated from AniCraft itself by `craftkit sync`; rerun it after updating the app.
