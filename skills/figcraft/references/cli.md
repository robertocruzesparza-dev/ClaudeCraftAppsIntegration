# FigCraft command line (figcraft-cli)

Run these through CraftKit with `craft_cli {app: "figcraft", args: [...]}`. Relative paths resolve in the primary folder.

Contents: [overview](#overview) · [export](#export) · [convert](#convert) · [render](#render) · [run](#run) · [info](#info)

## Overview

```text
FigCraft without a window

Files: .figcraft (native), .penpot (Penpot 2.x), .json (FigCraft or REST API file JSON), .fig (best effort; `info` lists what wasn't imported), .sketch (Sketch 48 or newer, best effort), .svg, .png/.jpg/.webp/.gif/.bmp (open as an image layer), camera raw files such as .rw2, .cr2, .cr3, .nef, .arw, .raf, .orf and .dng (developed as shot into an image layer).

Usage: figcraft-cli [OPTIONS] <COMMAND>

Commands:
  info      Pages, node counts, top-level frames, style/variable/image counts
  export    Export frames, a layer or the whole file
  convert   Convert by extension (.figcraft, .json, .svg, .png, .jpg, .webp, .pdf, .fig, .penpot)
  render    Render the whole page with its background as png, jpg or webp
  run       Run a script of commands in a headless session, one JSON result line per step
  commands  List every command with its label, shortcut, undoable flag (*) and parameters
  mcp       Serve MCP on stdio: the open app, headless, or attached to a running app
  plugin    Publish plugins to a server's plugin directory
  connect   Publish a code repository's component mappings (code connect) to a design file
  perf      Measure the hot paths on synthetic documents and print Markdown tables
  help      Print this message or the help of the given subcommand(s)

Options:
      --no-system-fonts
          Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app
          
          [env: FIGCRAFT_NO_SYSTEM_FONTS=]

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

Exit status:
  0  success
  1  a command failed
  2  usage error

A process ended by a signal exits 128 + the signal number (130 for Ctrl-C), as in the shell.

See docs/cli.md and docs/mcp.md.
```

## export

```text
Export frames, a layer or the whole file

<OUT> is a folder: one file per top-level frame of the page. An <OUT> with an image extension, or --node, writes one file. `fig` (or an <OUT> ending in .fig) writes the whole file as .fig, experimental: other apps may not open every file. `penpot` (or an <OUT> ending in .penpot) writes the whole file as a Penpot 2.x archive. The format comes from --format, else <OUT>'s extension, else png.

Usage: figcraft-cli export [OPTIONS] --out <OUT> <FILE>

Arguments:
  <FILE>
          The document to read

Options:
      --no-system-fonts
          Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app
          
          [env: FIGCRAFT_NO_SYSTEM_FONTS=]

  -o, --out <OUT>
          The folder or file to write

      --format <FORMAT>
          png, jpg, svg, webp, pdf, xml (Android Vector Drawable), fig or penpot

      --scale <N>
          Raster scale, in (0, 64]: 2 or 2x
          
          [default: 1]

      --page <NAME>
          The page to export (default the first non-divider page)

      --node <ID|NAME>
          The layer to export, by id (12 or 0:12) or name

      --bleed <LENGTH>
          PDF: grow each page by this bleed, in points or a length like 3mm or 0.125in (up to 2in)
          
          [default: 0]

      --crop-marks
          PDF: draw crop marks outside the bleed

      --bleed-marks
          PDF: draw bleed marks outside the bleed

      --cmyk
          PDF: write CMYK colour

      --vd-compat <bestEffort|exact|ignore>
          Android Vector Drawable: what the format can't draw is approximated (bestEffort), left out (exact) or dropped without notes (ignore)
          
          [default: bestEffort]

      --strict
          Write nothing and fail (exit 1, listing why) when the export would leave out or change content. For fig, penpot and xml, the formats that report what they can't hold

      --automation-read-root <DIR>
          Confine file access: a folder that may be read (repeatable; it must exist)

      --automation-write-root <DIR>
          Confine file access: a folder that may be read and written (repeatable; it must exist)

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version
```

## convert

```text
Convert by extension (.figcraft, .json, .svg, .png, .jpg, .webp, .pdf, .fig, .penpot)

Usage: figcraft-cli convert [OPTIONS] <IN> <OUT>

Arguments:
  <IN>   The document to read
  <OUT>  The file to write; its extension picks the format

Options:
      --in-place                     Allow OUT to be the file IN, replacing it
      --no-system-fonts              Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app [env: FIGCRAFT_NO_SYSTEM_FONTS=]
      --strict                       Write nothing and fail (exit 1, listing why) when OUT would leave out or change content. For .fig and .penpot, which report what they can't hold, and .figcraft, which holds everything
      --automation-read-root <DIR>   Confine file access: a folder that may be read (repeatable; it must exist)
      --automation-write-root <DIR>  Confine file access: a folder that may be read and written (repeatable; it must exist)
  -h, --help                         Print help
  -V, --version                      Print version
```

## render

```text
Render the whole page with its background as png, jpg or webp

Usage: figcraft-cli render [OPTIONS] --out <OUT.png> <FILE>

Arguments:
  <FILE>  The document to read

Options:
      --no-system-fonts              Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app [env: FIGCRAFT_NO_SYSTEM_FONTS=]
  -o, --out <OUT.png>                The image to write
      --scale <N>                    Raster scale, in (0, 64]: 2 or 2x [default: 1]
      --page <NAME>                  The page to render (default the first non-divider page)
      --automation-read-root <DIR>   Confine file access: a folder that may be read (repeatable; it must exist)
      --automation-write-root <DIR>  Confine file access: a folder that may be read and written (repeatable; it must exist)
  -h, --help                         Print help
  -V, --version                      Print version
```

## run

```text
Run a script of commands in a headless session, one JSON result line per step

The script is a JSON array (or JSON lines) of {"command": id, "params": {...}}, run as one all-or-nothing undo step.

Usage: figcraft-cli run [OPTIONS] <SCRIPT.json|SCRIPT.jsonl>

Arguments:
  <SCRIPT.json|SCRIPT.jsonl>
          The script to run

Options:
      --in <FILE>
          Open this file first instead of a new document

      --no-system-fonts
          Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app
          
          [env: FIGCRAFT_NO_SYSTEM_FONTS=]

      --out <FILE>
          Save the result here, by extension

      --in-place
          Allow --out to be the --in file, replacing it

      --strict
          Write nothing and fail (exit 1, listing why) when --out would leave out or change content. For .fig and .penpot, which report what they can't hold, and .figcraft, which holds everything

      --automation-read-root <DIR>
          Confine file access: a folder that may be read (repeatable; it must exist)

      --automation-write-root <DIR>
          Confine file access: a folder that may be read and written (repeatable; it must exist)

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version
```

## info

```text
Pages, node counts, top-level frames, style/variable/image counts

Usage: figcraft-cli info [OPTIONS] <FILE>

Arguments:
  <FILE>  The document to read

Options:
      --json                         Print JSON
      --no-system-fonts              Lay text out with the fonts built into FigCraft only, for renders that match on every machine (FIGCRAFT_NO_SYSTEM_FONTS=1 does the same). Otherwise installed fonts are indexed the first time text is laid out, as in the app [env: FIGCRAFT_NO_SYSTEM_FONTS=]
      --automation-read-root <DIR>   Confine file access: a folder that may be read (repeatable; it must exist)
      --automation-write-root <DIR>  Confine file access: a folder that may be read and written (repeatable; it must exist)
  -h, --help                         Print help
  -V, --version                      Print version
```
