---
name: soundcraft
description: "Edits and mixes audio in SoundCraft, a Pro Tools-class DAW, through the CraftKit MCP tools: multitrack sessions, clips, fades, inserts (EQ, compression, reverb, limiting), sends, automation, MIDI with built-in synths, loudness readings, and WAV, AIFF or FLAC bounces. Use when the user wants a podcast or voiceover cleaned up, a music bed, a multitrack mix, a master at a loudness target, sound effects, or an audio file converted or normalized. Do NOT use for laying audio under video in an edit (filmcraft)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and SoundCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# SoundCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "soundcraft"`.

Pro Tools-style multitrack sessions: tracks, clips, fades, mixer inserts and sends, automation, markers, MIDI with built-in instruments. `bounce_mix` renders the mix and reports peak and loudness.

## Start

`craft_tools {app: "soundcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `new_session {name?, sample_rate?, template?: blank\|demo}` · `open_session {path}` | start |
| `import_audio {path, track?, at?}` | WAV, AIFF, FLAC, MP3, OGG, AAC/M4A, ALAC, CAF onto a new or existing track |
| `execute {command, params}` · `batch {calls}` · `list_commands {filter}` | every command |
| `inspect_session {detail?}` | tracks, clips, mixer, automation, markers, selection |
| `bounce_mix {path, format?, bit_depth?, normalize?, start?, end?}` | render; returns `peak_db`, `true_peak_db`, `lufs` |
| `save_session {path}` | `.scraft` |

## Model

- Positions are samples (integers), `{"seconds": x}`, or strings such as `"0:12.500"` and `"bars_beats:5|1|000"`.
- Tracks are referenced by id or name. Programmatic calls never open dialogs.
- Tools marked APP_ONLY in `craft_tools` (screenshot, ui_*) need live mode.

## Recipe: mix and master check (tested)

```json
{"app":"soundcraft","tool":"new_session","arguments":{"template":"demo"}}
{"app":"soundcraft","tool":"inspect_session","arguments":{}}
{"app":"soundcraft","tool":"bounce_mix","arguments":{"path":"C:/…/primary/mix.wav","format":"wav","normalize":true}}
```
The demo session (Kick, Snare, Hats, Bass) bounced to about −15 LUFS with a −0.1 dBFS peak.

Your own material:
```json
{"app":"soundcraft","tool":"new_session","arguments":{"name":"Episode 12"}}
{"app":"soundcraft","tool":"import_audio","arguments":{"path":"C:/…/primary/voice.wav"}}
{"app":"soundcraft","tool":"execute","arguments":{"command":"mix.insert","params":{"track":"voice","slot":0,"plugin":"eq_7band"}}}
{"app":"soundcraft","tool":"execute","arguments":{"command":"mix.insert","params":{"track":"voice","slot":1,"plugin":"compressor"}}}
{"app":"soundcraft","tool":"execute","arguments":{"command":"edit.fades_create","params":{"clip":1,"side":"in","length":24000,"shape":"s-curve"}}}
{"app":"soundcraft","tool":"bounce_mix","arguments":{"path":"C:/…/primary/episode12.wav","format":"wav"}}
```
Track names and clip ids come from `inspect_session`.

## Built-in plugins (ids for `mix.insert {plugin}`)

EQ: `eq_1band`, `eq_7band`. Dynamics: `compressor`, `expander_gate`, `de_esser`, `maximizer`, `channel_strip`. Space: `room_reverb`, `plate_reverb`, `mod_delay`. Modulation: `auto_pan`, `chorus`, `flanger`, `phaser`, `ring_mod`, `freq_shifter`. Color: `saturator`, `lofi`, `rectifier`, `subharmonic`. Pitch and time: `pitch_shifter`, `time_shift`. Utility: `gain`, `trim`, `invert`, `dc_offset_removal`, `signal_generator`, `dither`. Instruments: `subtractive_synth`, `drum_synth`. `craft_cli {app: "soundcraft", args: ["plugins"]}` prints the current list; set parameters with `mix.insert_params {track, slot, params}`.

## Building blocks

- Tracks: `track.new {kind: audio|aux|master|midi|instrument|vca|folder, name, format: mono|stereo, instrument?}`.
- Mix: `mix.volume {tracks, db}`, `mix.pan`, `mix.insert`, `mix.insert_params`, `mix.send {track, bus, level_db}`, `automation.*`.
- Edit: `edit.*` (94: cut, trim, separate, duplicate, fades), `clip.gain {clips, db}`, `clip.loop`.
- MIDI: `track.new {kind: "instrument", instrument: "subtractive_synth"}`, then `midi.note_add {clip, pitch, start_ticks, length_ticks, velocity}` (`length_ticks` defaults to 480).
- Markers: `markers.*`. Transport and tempo: `transport.*`, `setup.*`.

## Loudness targets

Podcasts and streaming around −16 to −14 LUFS integrated with a true peak at or below −1 dBTP; broadcast −23 LUFS. Read `lufs` and `true_peak_db` from `bounce_mix`. Adjust with `maximizer` on the master, then bounce again.

## CLI one-shots

- `["info", "F.wav"]`: format, length, channels
- `["convert", "in.wav", "out.flac", …]`: resample, bit depth, normalize (see `references/cli.md`)
- `["describe", "mix.insert"]`: one command's details

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus SoundCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 485 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from SoundCraft itself by `craftkit sync`; rerun it after updating the app.
