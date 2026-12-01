---
name: filmcraft
description: "Edits video in FilmCraft, a Premiere Pro-class app, through the CraftKit MCP tools: sequences, timeline placement, titles and graphics, transitions, color looks and LUTs, captions, narration, audio levels, and H.264, HEVC, ProRes, DNxHR, GIF or audio exports; it also probes media files. Use when the user wants footage cut or assembled, titles, captions or music added to a video, a color grade, an MP4 export, or a video file's codec, size or duration checked. Do NOT use for designing animated titles from scratch (effectcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and FilmCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# FilmCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "filmcraft"`.

Premiere-style non-linear editing: a project of bins and media items, sequences with video and audio tracks, clips placed on a timeline. Every edit is an engine command.

## Start

`craft_tools {app: "filmcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `command_run {id, params}` · `command_batch {steps}` · `command_list {filter}` | every edit (undoable) |
| `media_import {paths, bin?}` | bring files into the project; returns item ids |
| `project_inspect` · `sequence_inspect` · `doc_inspect` | ids for items, clips, tracks; durations |
| `render_preview {seconds, max_side}` · `render_frame` | look at the Program frame at a time |

## Model

- Time is in ticks: **254016000000 per second**. Most commands also accept `seconds`, `frame` or `timecode`. Prefer `seconds`.
- Project items (media, sequences, mattes) have item ids; placed clips get clip ids. `project_inspect` and `sequence_inspect` list both.
- Tracks are named `V1`, `V2`… and `A1`, `A2`…; `"new"` makes one.
- FilmCraft has no sandbox flags. Use absolute paths in the primary folder.

## Recipe: titled clip to MP4 (tested)

```json
{"app":"filmcraft","tool":"command_run","arguments":{"id":"file.newSequence","params":{"name":"Promo","width":1280,"height":720,"fps":30}}}
{"app":"filmcraft","tool":"command_run","arguments":{"id":"file.newColorMatte","params":{"color":"#1F3A93","seconds":3}}}
{"app":"filmcraft","tool":"media_import","arguments":{"paths":["C:/…/primary/title.mp4"]}}
{"app":"filmcraft","tool":"project_inspect","arguments":{}}
{"app":"filmcraft","tool":"command_run","arguments":{"id":"timeline.place","params":{"item":8,"track":"V1","seconds":0}}}
{"app":"filmcraft","tool":"command_run","arguments":{"id":"graphics.newText","params":{"text":"CraftKit Promo","seconds":3,"position":[640,360]}}}
{"app":"filmcraft","tool":"render_preview","arguments":{"seconds":1.5,"max_side":480}}
{"app":"filmcraft","tool":"command_run","arguments":{"id":"file.exportMedia","params":{"path":"C:/…/primary/promo.mp4","format":"h264","wait":true}},"timeoutSec":900}
```

Item ids (8 above) come from the `file.newColorMatte` / `media_import` results or `project_inspect`.

## Gotchas (seen in testing)

- `file.exportMedia` returns a job immediately and renders in the background. Pass `"wait": true` to get the finished file in the same call, or poll `command_run jobs.list` until `finished: true`. If the session ends first, the export is lost.
- Offline media (missing or unreadable files) renders as placeholder frames and is listed in `offlineMedia`. Check that list after every export.
- `graphics.newText` makes a graphic clip on the timeline at the playhead (or `time`). Style it with `graphics.set {clip, layer, props: {font, font_style, size, …}}`.

## Building blocks

- Timeline: `timeline.place {item | items, track, seconds, insert?}`, `sequence.addEdit {time}` (razor), `trim.*`, `clip.speedDuration`, `clip.audioGain`, `clip.enable`, `clip.link`, `sequence.applyVideoTransition {clip, effect: "Cross Dissolve", frames, edge}`.
- Graphics: `graphics.newText`, `graphics.newShape {shape, position, size}`, `graphics.set`, `graphics.setText`.
- Color: `lumetri.presets`, `lumetri.applyPreset {name, clips}`, `lumetri.setLook {lut}`, `lumetri.applyMatch`, `lumetri.exportCube`.
- Effects: `effects.apply {clips, effect: "Gaussian Blur" …}`, `masks.*`.
- Captions: `captions.add {text, seconds, durationSeconds}`, `captions.import {path}` (SRT/VTT), and `burnCaptions: true` or `captionSidecar: "srt"` on export.
- Narration: `tts.voices`, `tts.create {text, voice, track}`.
- Audio: `mixer.*`, `essentialSound.*`, `loudnessLufs` on export (for example −14 for web, −23 for broadcast).
- Export: `file.exportMedia {path, format: h264|hevc|prores|dnxhr|gif|png|wav|mp3…, width?, height?, fps?, crf?, bitrateKbps?, preset?, wait: true}`. Presets: `craft_cli filmcraft export --list-presets`.

## CLI one-shots

- `["probe", "F.mp4"]`: codec, size, frame rate, duration, audio streams, color (use it to verify any video from any app)
- `["--project", "P.fcproj", "export", "out.mp4", "--preset", "…"]` exports a saved project's active sequence and waits
- `["--demo", "inspect"]` shows the built-in demo project's structure, which is handy for learning ids

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus FilmCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 748 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from FilmCraft itself by `craftkit sync`; rerun it after updating the app.
