# Craft Anything command line (craft-anything-cli)

Run these through CraftKit with `craft_cli {app: "craft-anything", args: [...]}`. Relative paths resolve in the primary folder.

Contents: [overview](#overview) · [triage](#triage) · [report](#report) · [capabilities](#capabilities) · [doctor](#doctor)

## Overview

```text
Craft Anything on the command line: every tool, the MCP server, setup and doctor.

Usage: craft-anything-cli.exe [OPTIONS] <COMMAND>

Commands:
  mcp           Run the MCP server on stdin/stdout
  setup         Connect Craft Anything to your coding-agent apps
  doctor        Check the install, registrations, engines, AI backends and the MCP server
  uninstall     Remove Craft Anything's registrations and skill from agent apps
  commands      List every tool
  capabilities  What this install can do: toolsets, tool availability, engines
  triage        Open a file and run a first look at it
  report        Write a readable investigation report (Markdown or HTML) from findings and evidence
  chat          Ask the AI agent a question about a target (streams to stdout)
  rebuild       Study a website, app or game and have a coding agent rebuild it in a new project folder
  ai            Manage AI backends
  help          Print this message or the help of the given subcommand(s)

Options:
      --format <FORMAT>    Output format. `--output-format` always means this, even after a tool that has its own `--format` [default: json] [possible values: json, jsonl, md, text, csv, tsv]
      --json               Shorthand for --format json
      --project <PROJECT>  A project folder (`*.cany`): evidence, memory and the journal are kept there. Created if missing
      --allow-run          Allow tools that run code or change a device without asking
      --deep               Deep mode for this run only: tools may read a target's code, files and page source
      --clean-room         Clean room for this run only, whatever Settings say: nothing inside a target is read
  -h, --help               Print help
  -V, --version            Print version

Every tool is also a subcommand: `craft-anything-cli commands` lists them, `craft-anything-cli <tool> --help` shows its options.
When a tool has its own --format option (core-target-open, ...), --format after the tool name goes to the tool; pick the output with --output-format (or --format before the tool name). `report` has no format option of its own: use `report --html` for HTML.
```

## triage

```text
Open a file and run a first look at it

Usage: craft-anything-cli.exe triage [OPTIONS] <PATH>

Arguments:
  <PATH>  

Options:
      --format <FORMAT>    Output format. `--output-format` always means this, even after a tool that has its own `--format` [default: json] [possible values: json, jsonl, md, text, csv, tsv]
      --json               Shorthand for --format json
      --project <PROJECT>  A project folder (`*.cany`): evidence, memory and the journal are kept there. Created if missing
      --allow-run          Allow tools that run code or change a device without asking
      --deep               Deep mode for this run only: tools may read a target's code, files and page source
      --clean-room         Clean room for this run only, whatever Settings say: nothing inside a target is read
  -h, --help               Print help
```

## report

```text
Write a readable investigation report (Markdown or HTML) from findings and evidence

Usage: craft-anything-cli.exe report [OPTIONS] [PATH]

Arguments:
  [PATH]  Optional target to open first (its sha256 ties evidence to a file). Omit to report on the open project's memory and ledger

Options:
      --format <FORMAT>    Output format. `--output-format` always means this, even after a tool that has its own `--format` [default: json] [possible values: json, jsonl, md, text, csv, tsv]
      --html               Write a self-contained HTML page instead of Markdown
      --json               Shorthand for --format json
      --out <OUT>          Write to this file instead of printing to stdout
      --no-evidence        Leave out the evidence-ledger appendix
      --project <PROJECT>  A project folder (`*.cany`): evidence, memory and the journal are kept there. Created if missing
      --allow-run          Allow tools that run code or change a device without asking
      --deep               Deep mode for this run only: tools may read a target's code, files and page source
      --clean-room         Clean room for this run only, whatever Settings say: nothing inside a target is read
  -h, --help               Print help
```

## capabilities

```text
What this install can do: toolsets, tool availability, engines

Usage: craft-anything-cli.exe capabilities [OPTIONS]

Options:
      --format <FORMAT>    Output format. `--output-format` always means this, even after a tool that has its own `--format` [default: json] [possible values: json, jsonl, md, text, csv, tsv]
      --json               Shorthand for --format json
      --project <PROJECT>  A project folder (`*.cany`): evidence, memory and the journal are kept there. Created if missing
      --allow-run          Allow tools that run code or change a device without asking
      --deep               Deep mode for this run only: tools may read a target's code, files and page source
      --clean-room         Clean room for this run only, whatever Settings say: nothing inside a target is read
  -h, --help               Print help
```

## doctor

```text
Check the install, registrations, engines, AI backends and the MCP server

Usage: craft-anything-cli.exe doctor [OPTIONS]

Options:
      --client <CLIENTS>   Only check these clients (repeatable)
      --format <FORMAT>    Output format. `--output-format` always means this, even after a tool that has its own `--format` [default: json] [possible values: json, jsonl, md, text, csv, tsv]
      --json               Shorthand for --format json
      --project <PROJECT>  A project folder (`*.cany`): evidence, memory and the journal are kept there. Created if missing
      --allow-run          Allow tools that run code or change a device without asking
      --deep               Deep mode for this run only: tools may read a target's code, files and page source
      --clean-room         Clean room for this run only, whatever Settings say: nothing inside a target is read
  -h, --help               Print help
```
