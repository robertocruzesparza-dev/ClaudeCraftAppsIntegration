# DeckCraft command line (deckcraft-cli)

Run these through CraftKit with `craft_cli {app: "deckcraft", args: [...]}`. Relative paths resolve in the primary folder.

Contents: [overview](#overview) · [render](#render) · [convert](#convert) · [run](#run) · [info](#info) · [describe](#describe) · [render-transition](#render-transition)

## Overview

```text
deckcraft-cli works on DeckCraft presentations (.deckcraft, .pptx) without a window.

  info               print a presentation's slides, layouts and theme as JSON
  render             draw slides as PNG images
  render-transition  draw frames of the transition into a slide as PNG images
  convert            save a presentation in the format OUT's extension names
  run                run commands on a presentation, then save or export it
  commands           list the commands run can use, one per line
  describe           explain one command and its parameters
  app                run a command in the DeckCraft app started with --control
  mcp                serve the commands to an agent over MCP on stdio
  bench              time opening, drawing, saving and exporting a presentation
  links              print the DeckCraft community and project links
  --version          print the version

A presentation is edited by running commands on it:

  deckcraft-cli run --cmd 'slide.new={"title":"Q3 results"}' --save q3.deckcraft

`deckcraft-cli help SUBCOMMAND`, or `deckcraft-cli SUBCOMMAND --help`, explains one subcommand;
`deckcraft-cli help run` explains how to write a command.

If an output reader closes early, run, render, render-transition and convert continue; their exit
status reflects the work, not output delivery. Stop the process to cancel them.
```

## render

```text
usage: deckcraft-cli render (FILE | --sample) [--slide N | --all] [--scale S] [--edit] [--transparent] OUT

Draws slides of FILE, or of the sample presentation with --sample, as PNG images. FILE comes first;
OUT is the image to write. With --all, OUT is a folder that gets one slide-01.png, slide-02.png… per
slide. Prints each image's path and size.

  --slide N        the slide at index N; indices start at 0, and 0 is the default
  --scale S        pixels per point, 2 by default: a 960×540 slide becomes 1920×1080
  --edit           draw what the editor shows: placeholder prompts and their dashed outlines
  --transparent    leave the slide background out, so only what is on the slide is drawn

  deckcraft-cli render deck.deckcraft --slide 2 slide-3.png
```

## convert

```text
usage: deckcraft-cli convert IN OUT

Opens IN (.deckcraft or .pptx) and writes it to OUT, in the format OUT's extension names:
.deckcraft, .pptx, .pdf, .txt or .md for the outline, .png or .jpg for the first slide, .gif for an
animated GIF with one frame per slide. Other extensions are refused. Prints OUT.

  deckcraft-cli convert deck.deckcraft deck.pptx
```

## run

```text
usage: deckcraft-cli run [--in FILE | --sample] [--cmd COMMAND[=PARAMS] | --cmd-file FILE]... [--save OUT] [--export OUT [--export-params JSON]] [--print]

Runs commands, in order, on one presentation: FILE with --in, the sample presentation with --sample,
else a new one with an empty title slide. Then --save writes the presentation: .deckcraft keeps
everything; .pptx, .pdf and .md (the outline) are written as convert writes them. --export writes the
current slide as .png or .jpg, or the presentation as .pdf, .pptx or an animated .gif (one frame per
slide). --export-params passes file.export options as one JSON object, such as
'{"width": "large", "secondsPerSlide": 3, "loop": false, "slides": [0, 1, 2]}' for a GIF
(`deckcraft-cli describe file.export` lists them).

Each --cmd is one command: COMMAND is a command id, then `=`, then the command's parameters as one
JSON object. Quote it for the shell. A command that needs no parameters is just its id.

--cmd-file FILE reads the same commands from a UTF-8 text file, one per line, avoiding shell quoting
and command-line length limits. Each line can be up to 16 MiB, including commands with embedded
media data. Blank lines and full-line # comments are ignored, as is surrounding whitespace. CRLF
line endings and an optional UTF-8 BOM at the start of the file are accepted.
Repeat --cmd-file or mix it with --cmd: commands execute in the order those options appear.
File errors name the path; line-reading, JSON and command errors also name the line number.

  deckcraft-cli run --cmd-file commands.txt --cmd slide.next --save result.deckcraft

  deckcraft-cli run \
    --cmd 'slide.new={"layout":"titleOnly","title":"Q3 results"}' \
    --cmd 'shape.insert={"preset":"roundRect","rect":[80,160,320,120],"text":"Revenue"}' \
    --cmd 'format.size={"size":28}' \
    --save q3.deckcraft

`deckcraft-cli commands` lists the command ids; `deckcraft-cli describe COMMAND` explains one and its
parameters.

What the ids don't say:
- Positions and sizes are in points on a 960×540 slide, x to the right and y down; a rect is
  [x, y, width, height].
- Slide indices start at 0. slide.new inserts after the current slide and makes the new one current;
  slide.go {"index": N} makes slide N current.
- Shape ids are looked up on the current slide only.
- A command that adds a shape (shape.insert, insert.textBox, insert.table…) selects it. format.* acts
  on the selected text or shapes; edit.select {"ids": [...]} selects others. Many shape commands
  take the ids directly; `deckcraft-cli describe COMMAND` says what a command acts on.

If a command fails, run stops there and saves nothing. --print shows each command's answer, such as
the id of an inserted shape.
```

## info

```text
usage: deckcraft-cli info FILE

Prints FILE (.deckcraft or .pptx) as JSON: its slides (index, id, title, layout, how many shapes,
notes, transition), its layouts, theme fonts, sections and slide size.

The shapes of one slide, with their ids, boxes and text, come from the slide.inspect command:

  deckcraft-cli run --in deck.deckcraft --print --cmd 'slide.inspect={"index":0}'
```

## describe

```text
usage: deckcraft-cli describe COMMAND

Explains one command: what it is in the app, each of its parameters, what it answers, and how run
calls it.

  deckcraft-cli describe shape.insert
```

## render-transition

```text
usage: deckcraft-cli render-transition FILE --slide N --t T[,T...] [--width PX] OUT.png

Draws the transition into slide N of FILE at each time T, from 0 (the slide before) to 1 (slide N),
as PNG images. With one T, OUT.png is the image; with several, each frame is written next to it as
OUT-t0.250.png and so on. Prints each image's path, size, transition and time.

  --slide N    the slide the transition leads into; indices start at 0
  --t T,T...   the times to draw, comma-separated
  --width PX   the image width in pixels, twice the slide width in points by default

  deckcraft-cli render-transition deck.deckcraft --slide 1 --t 0.25,0.5,0.75 fade.png
```
