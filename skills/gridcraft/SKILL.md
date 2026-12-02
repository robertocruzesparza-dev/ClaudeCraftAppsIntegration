---
name: gridcraft
description: "Builds and analyzes spreadsheets in GridCraft, an Excel-class app, through the CraftKit MCP tools: values and formulas, formatting, tables, sorting and filtering, pivot tables, native charts, and XLSX, CSV, TSV, JSON, HTML or PDF output. Use when the user wants a workbook, budget, financial model, data cleanup, chart from data, formula check, CSV-to-XLSX conversion or a sheet exported to PDF. Do NOT use for charts that belong on a slide (deckcraft) or for databases and data pipelines."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and GridCraft installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# GridCraft

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "gridcraft"`.

Excel-style spreadsheets. Reads and writes XLSX, CSV, TSV and JSON; exports HTML and PDF. Hundreds of worksheet functions (`references/functions.md`).

## Start

`craft_tools {app: "gridcraft"}` once per session. Core tools:

| Tool | Use |
|---|---|
| `new_workbook {sample?}` · `open_workbook {path}` | start |
| `write_range {range, values}` | 2D array; strings starting with `=` are formulas |
| `set_cell {cell, input}` · `get_cell {cell}` | one cell |
| `read_range {range, formatted?, formulas?}` | computed values back (formatted as shown, or the formulas) |
| `format_range {range, bold?, italic?, fillColor?, fontColor?, fontName?, fontSize?, numberFormat?, horizontalAlign?, borders?, wrapText?}` | styling |
| `create_table {range, name?, style?, header?}` · `sort_range` · `filter` | structure |
| `insert_chart {range, type, title?, at?, subtype?}` | native chart anchored at a cell |
| `evaluate_formula {formula, cell?}` | try a formula without changing the sheet |
| `inspect_workbook` | sheets, used ranges, tables, charts, names |
| `save_workbook {path}` | by extension |
| `execute_command {command, params}` · `list_commands {search}` · `list_functions {search, category}` | everything else |

## Model

- A1 notation: `"B2"`, `"A1:D10"`, `"Sheet2!A1:B3"`.
- Several workbooks can be open; tools take `doc` to pick one.
- GridCraft has no sandbox flags. Use absolute paths in the primary folder; in Claude Code, CraftKit's guard hook asks before other paths (Chat and Cowork run no hooks).

## Recipe: small model with a chart (tested)

```json
{"app":"gridcraft","tool":"new_workbook","arguments":{}}
{"app":"gridcraft","tool":"write_range","arguments":{"range":"A1:C5","values":[["Month","Revenue","Cost"],["Jan",1200,800],["Feb",1500,900],["Mar",1800,950],["Total","=SUM(B2:B4)","=SUM(C2:C4)"]]}}
{"app":"gridcraft","tool":"format_range","arguments":{"range":"A1:C1","bold":true,"fillColor":"#1F3A93","fontColor":"#FFFFFF"}}
{"app":"gridcraft","tool":"format_range","arguments":{"range":"B2:C5","numberFormat":"$#,##0"}}
{"app":"gridcraft","tool":"insert_chart","arguments":{"range":"A1:C4","type":"column","title":"Revenue vs Cost","at":"E2"}}
{"app":"gridcraft","tool":"read_range","arguments":{"range":"A1:C5","formatted":true}}
{"app":"gridcraft","tool":"save_workbook","arguments":{"path":"C:/…/primary/q1.xlsx"}}
```

## Looking at a sheet

There is no headless screenshot (`screenshot` needs the desktop app). Read values with `read_range`. To see layout and charts, render through PDF:
```json
{"tool":"craft_cli","args":{"app":"gridcraft","args":["convert","C:/…/q1.xlsx","C:/…/q1.pdf"]}}
{"tool":"craft_cli","args":{"app":"pdfcraft","args":["render","C:/…/q1.pdf","--page","1","--dpi","72","--out","C:/…/q1.png"],"preview":true}}
```

## Gotchas

- A chart placed beside the data can be split across PDF pages. Before converting, set `execute_command pageLayout.orientation {orientation: "landscape"}` and `pageLayout.scaleToFit {width: 1, height: 1}`.
- `read_range` without `formatted` returns raw numbers; with it, the displayed strings (`"$1,200"`).
- Check every formula result with `read_range` before reporting numbers. A wrong range gives a plausible but wrong total.

## Command families

`home.*` (64: formatting, alignment, number formats, conditional formatting), `insert.*`, `table.*`, `chart.*`, `data.*` (42: sort, filter, validation, text to columns, remove duplicates), `formulas.*` (32: names, auditing, calculation), `pivot.*` (22), `pageLayout.*`, `review.*`, `sheet.*`. All in `references/commands.md`.

## CLI one-shots

- `["info", "F.xlsx", "--json"]`: sheets, used ranges, tables, charts, names
- `["cat", "F.xlsx", "--range", "A1:D20", "--csv"]`, `["cat", "F.xlsx", "--formulas"]`
- `["eval", "=PMT(5%/12,360,-300000)"]`, or `["eval", "=SUM(B2:B4)", "--in", "F.xlsx"]`
- `["convert", "in.csv", "out.xlsx"]`, `["convert", "in.xlsx", "out.pdf"]`, `["convert", "in.xlsx", "out.json", "--sheet", "Data"]`
- `["check", "F.xlsx", "--json"]` compares cached values with a recalculation and checks XLSX round-trip fidelity

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus GridCraft's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 391 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.
- [references/functions.md](references/functions.md): the worksheet functions by category, for checking a formula before writing it.

These files are generated from GridCraft itself by `craftkit sync`; rerun it after updating the app.
