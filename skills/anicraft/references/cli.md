# AniCraft command line (anicraft-cli)

Run these through CraftKit with `craft_cli {app: "anicraft", args: [...]}`. Relative paths resolve in the primary folder.

Contents: [overview](#overview) · [render](#render) · [render-seq](#render-seq) · [gif](#gif) · [export](#export) · [run](#run) · [exec](#exec) · [new](#new) · [guide](#guide) · [info](#info)

## Overview

```text
AniCraft without a window: headless animation engine, MCP server and the app's control channel

Usage: anicraft-cli <COMMAND>

Commands:
  info        Print a document's state as JSON
  fla-dump    List the streams and CPic* record tags of a legacy Flash 8-CS4 .fla file as JSON
  render      Render one frame to a PNG file
  render-seq  Render a frame range to numbered PNG files in a folder
  gif         Write an animated GIF
  apng        Write an animated PNG, in full colour with real transparency
  webp        Write an animated WebP (lossless), in full colour with real transparency
  export      Export in any format: a built-in one or an exporter plug-in
  formats     List every export format, plug-ins included, as JSON
  commands    List every command with its parameters, as JSON
  run         Run a script on a document: a JSON array of {cmd, params}, or a saved command
  exec        Run one command on a document and print its result
  new         Create an empty document
  guide       Write the user guide as HTML pages, or search it
  bench       Performance probe on a generated stress document (use --release)
  serve       Serve JSON-lines requests on stdin and stdout
  mcp         Serve the Model Context Protocol on stdin and stdout, for AI assistants (docs/mcp.md)
  help        Print this message or the help of the given subcommand(s)

Options:
  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

Frame flags on the command line (--frame, --from, --to) are 1-based, as in the timeline. Frame numbers inside JSON params, scripts and command results are 0-based, as everywhere in the engine.

Exit status:
  0  success
  1  a command failed
  2  usage error

A process ended by a signal exits 128 + the signal number (130 for Ctrl-C), as in the shell.
```

## render

```text
Render one frame to a PNG file

Usage: anicraft-cli render [OPTIONS] --out <FRAME.PNG> [FILE]

Arguments:
  [FILE]  The document

Options:
      --sample            Use the built-in sample instead of a file
      --out <FRAME.PNG>   The PNG file to write
      --frame <N>         The frame, counting from 1 (the first one without it)
      --scale <S>         Scale of the stage, 1 for its own size
      --plugins <FOLDER>  Load the WebAssembly plug-ins in a folder first [env: ANICRAFT_PLUGINS=]
  -h, --help              Print help
  -V, --version           Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
Frame flags on the command line (--frame, --from, --to) are 1-based, as in the timeline. Frame numbers inside JSON params, scripts and command results are 0-based, as everywhere in the engine.
```

## render-seq

```text
Render a frame range to numbered PNG files in a folder

Usage: anicraft-cli render-seq [OPTIONS] --out-dir <DIR> [FILE]

Arguments:
  [FILE]  The document

Options:
      --sample            Use the built-in sample instead of a file
      --out-dir <DIR>     The folder to write frame_00001.png, ... into
      --from <N>          First frame, counting from 1
      --to <N>            Last frame, counting from 1
      --scale <S>         Scale of the stage, 1 for its own size
      --plugins <FOLDER>  Load the WebAssembly plug-ins in a folder first [env: ANICRAFT_PLUGINS=]
  -h, --help              Print help
  -V, --version           Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
Frame flags on the command line (--frame, --from, --to) are 1-based, as in the timeline. Frame numbers inside JSON params, scripts and command results are 0-based, as everywhere in the engine.
```

## gif

```text
Write an animated GIF

Usage: anicraft-cli gif [OPTIONS] --out <ANIM.GIF> [FILE]

Arguments:
  [FILE]  The document

Options:
      --sample                Use the built-in sample instead of a file
      --out <ANIM.GIF>        The GIF file to write
      --from <N>              First frame, counting from 1
      --to <N>                Last frame, counting from 1
      --scale <S>             Scale of the stage, 1 for its own size
      --overwrite [<yes|no>]  Replace the file if it exists (`--overwrite yes` still works) [default: no]
      --plugins <FOLDER>      Load the WebAssembly plug-ins in a folder first [env: ANICRAFT_PLUGINS=]
  -h, --help                  Print help
  -V, --version               Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
Frame flags on the command line (--frame, --from, --to) are 1-based, as in the timeline. Frame numbers inside JSON params, scripts and command results are 0-based, as everywhere in the engine.
```

## export

```text
Export in any format: a built-in one or an exporter plug-in

The built-in formats are gif, apng, webp, lottie, html, video, svg, png, png-sequence, svg-sequence and sprite-sheet; exporter plug-ins are named by id and need --plugins. `formats` lists them all. --options are the plug-in's options, or a built-in's extra params, as a JSON object.

Usage: anicraft-cli export [OPTIONS] --format <ID> --out <PATH> [FILE]

Arguments:
  [FILE]
          The document

Options:
      --sample
          Use the built-in sample instead of a file

      --format <ID>
          The format id (`formats` lists them)

      --out <PATH>
          The file to write, or the folder for a sequence

      --from <N>
          First frame, counting from 1

      --to <N>
          Last frame, counting from 1

      --frame <N>
          The frame of png and svg, counting from 1

      --options <JSON>
          Extra parameters of the format, as a JSON object

      --overwrite [<yes|no>]
          Replace the file if it exists (`--overwrite yes` still works)
          
          [default: no]

      --plugins <FOLDER>
          Load the WebAssembly plug-ins in a folder first
          
          [env: ANICRAFT_PLUGINS=]

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
Frame flags on the command line (--frame, --from, --to) are 1-based, as in the timeline. Frame numbers inside JSON params, scripts and command results are 0-based, as everywhere in the engine.
```

## run

```text
Run a script on a document: a JSON array of {cmd, params}, or a saved command

The steps are one undo step, and nothing changes if one fails. With FILE, the document is FILE; with --sample, the first argument is the script.

Usage: anicraft-cli run [OPTIONS] <FILE> <SCRIPT>
       anicraft-cli run [OPTIONS] --sample <SCRIPT>

Arguments:
  <FILE> [SCRIPT]...
          FILE and the script, or only the script with --sample

Options:
      --sample
          Use the built-in sample instead of a file

      --save <OUT.ANICRAFT>
          Save the document afterwards, to this file

      --in-place
          Let --save replace the document that was opened

      --plugins <FOLDER>
          Load the WebAssembly plug-ins in a folder first
          
          [env: ANICRAFT_PLUGINS=]

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
```

## exec

```text
Run one command on a document and print its result

With FILE, the arguments are FILE, the command id and its JSON params; with --sample, the command id and its JSON params.

Usage: anicraft-cli exec [OPTIONS] <FILE> <COMMAND> [PARAMS]
       anicraft-cli exec [OPTIONS] --sample <COMMAND> [PARAMS]

Arguments:
  <FILE> [COMMAND] [PARAMS]...
          FILE, the command id and its JSON params; with --sample, the id and the params

Options:
      --sample
          Use the built-in sample instead of a file

      --save <OUT.ANICRAFT>
          Save the document afterwards, to this file

      --in-place
          Let --save replace the document that was opened

      --plugins <FOLDER>
          Load the WebAssembly plug-ins in a folder first
          
          [env: ANICRAFT_PLUGINS=]

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
```

## new

```text
Create an empty document

Usage: anicraft-cli new [OPTIONS] --out <FILE.ANICRAFT>

Options:
      --out <FILE.ANICRAFT>  The document to write
      --width <W>            Stage width in pixels
      --height <H>           Stage height in pixels
      --fps <F>              Frames per second
  -h, --help                 Print help
  -V, --version              Print version
```

## guide

```text
Write the user guide as HTML pages, or search it

Usage: anicraft-cli guide --out <FOLDER>
       anicraft-cli guide <COMMAND>

Commands:
  search  Search the user guide: chapter, heading, page and a passage for each result, best first
  help    Print this message or the help of the given subcommand(s)

Options:
      --out <FOLDER>  The folder to write the pages to (open index.html)
  -h, --help          Print help
  -V, --version       Print version
```

## info

```text
Print a document's state as JSON

Usage: anicraft-cli info [OPTIONS] [FILE]

Arguments:
  [FILE]  The document

Options:
      --sample            Use the built-in sample instead of a file
      --plugins <FOLDER>  Load the WebAssembly plug-ins in a folder first [env: ANICRAFT_PLUGINS=]
  -h, --help              Print help
  -V, --version           Print version

The document is an .anicraft file, an Animate document (.fla, .xfl) or `--sample`, a built-in sample.
```
