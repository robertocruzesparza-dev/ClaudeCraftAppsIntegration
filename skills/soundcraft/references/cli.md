# SoundCraft command line (soundcraft-cli)

Run these through CraftKit with `craft_cli {app: "soundcraft", args: [...]}`. Relative paths resolve in the primary folder.

Contents: [overview](#overview) · [convert](#convert) · [run](#run) · [script](#script) · [info](#info) · [describe](#describe)

## Overview

```text
soundcraft-cli: SoundCraft without a window

Usage: soundcraft-cli <COMMAND>

Commands:
  info      Print an audio file's format as JSON, or a .scraft session's summary
  convert   Convert an audio file: resample, change the bit depth, normalize
  run       Run engine commands on a new, demo or saved session
  script    Run a file of engine commands, one `ID JSON` per line
  commands  List the engine commands
  describe  Print one engine command's details as JSON
  app       Call a running app's control channel
  mcp       Serve MCP on stdin and stdout
  parity    Print the parity report (markdown)
  plugins   List the built-in plugins
  help      Print this message or the help of the given subcommand(s)

Options:
  -h, --help     Print help
  -V, --version  Print version
```

## convert

```text
Convert an audio file: resample, change the bit depth, normalize

Dithers only when the output loses resolution, unless --dither or --no-dither says otherwise.

Usage: soundcraft-cli convert [OPTIONS] <IN> <OUT>

Arguments:
  <IN>
          The audio file to read (wav, wave, bwf, rf64, aif, aiff, aifc, flac, mp3, mp2, mp1, mpa, ogg, oga, opus, m4a, m4b, mp4, mov, aac, adts, ac3, eac3, ec3, caf, mkv, mka, webm)

  <OUT>
          The audio file to write; its extension picks the format (wav, wave, bwf, aif, aiff, aifc, flac)

Options:
      --bit-depth <16|24|32f>
          The output's bit depth
          
          [default: 24]
          [possible values: 16, 24, 32f]

      --rate <HZ>
          Resample to this sample rate

      --normalize
          Normalize the peak to -0.1 dBFS

      --dither
          Always dither

      --no-dither
          Never dither

      --in-place
          Allow an <OUT> that is the <IN> file, replacing the original

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version
```

## run

```text
Run engine commands on a new, demo or saved session

Prints each command's JSON result on one line, then bounces, saves and inspects, in that order. The --inspect JSON is pretty-printed unless --compact is given.

Usage: soundcraft-cli run [OPTIONS]

Options:
      --cmd <ID[=JSON]>
          An engine command, with its JSON parameters after `=` (default {}); repeat for several, run in order

      --in <S.scraft>
          Open this session first

      --demo
          Start from the demo session
          
          [alias: --sample]

      --bounce <OUT>
          Bounce the mix to this file at the end; without --start and --end, the whole session

      --start <T>
          Where the bounce starts: seconds (12.5) or a time string

      --end <T>
          Where the bounce ends: seconds (12.5) or a time string

      --save <S.scraft>
          Save the session to this file at the end, replacing it

      --inspect
          Print the session as JSON at the end

      --compact
          Print the --inspect JSON on one line instead of pretty-printed

      --in-place
          Allow a --save that is the --in session, replacing the original

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version
```

## script

```text
Run a file of engine commands, one `ID JSON` per line

Blank lines and lines starting with # are skipped. A failing line stops the script unless --keep-going is given.

Usage: soundcraft-cli script [OPTIONS] <FILE>

Arguments:
  <FILE>
          The script to run

Options:
      --keep-going
          Continue after command errors and finish requested output, then exit nonzero if any command failed. Malformed JSON stops immediately

      --in <S.scraft>
          Open this session first

      --demo
          Start from the demo session
          
          [alias: --sample]

      --bounce <OUT>
          Bounce the mix to this file at the end; without --start and --end, the whole session

      --start <T>
          Where the bounce starts: seconds (12.5) or a time string

      --end <T>
          Where the bounce ends: seconds (12.5) or a time string

      --save <S.scraft>
          Save the session to this file at the end, replacing it

      --inspect
          Print the session as JSON at the end

      --compact
          Print the --inspect JSON on one line instead of pretty-printed

      --in-place
          Allow a --save that is the --in session, replacing the original

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version
```

## info

```text
Print an audio file's format as JSON, or a .scraft session's summary

Usage: soundcraft-cli info [OPTIONS] <FILE>

Arguments:
  <FILE>  An audio file (wav, wave, bwf, rf64, aif, aiff, aifc, flac, mp3, mp2, mp1, mpa, ogg, oga, opus, m4a, m4b, mp4, mov, aac, adts, ac3, eac3, ec3, caf, mkv, mka, webm) or a .scraft session

Options:
      --compact  One line of JSON instead of pretty-printed (a .scraft summary is text and ignores it)
  -h, --help     Print help
  -V, --version  Print version
```

## describe

```text
Print one engine command's details as JSON

Usage: soundcraft-cli describe [OPTIONS] <ID>

Arguments:
  <ID>  The command's id, such as file.bounce_mix

Options:
      --compact  One line of JSON instead of pretty-printed
  -h, --help     Print help
  -V, --version  Print version
```
