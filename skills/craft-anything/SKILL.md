---
name: craft-anything
description: "Investigates how software works with Craft Anything, an evidence-based reverse-engineering workbench, through the CraftKit MCP tools: targets, hypotheses, findings, unknowns and reports kept in a .cany project. Use when the user wants an unknown file or file format triaged, a feature of a program, app, website or game explained, two versions of an application compared, a crash explained, or a clean rebuild of something planned. Do NOT use for making creative files (use the craftkit router)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and Craft Anything installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# Craft Anything

Tools: `craftkit:craft_tools`, `craftkit:craft_call` and `craftkit:craft_cli` from the CraftKit MCP server, with `app: "craft-anything"`.

An investigation workbench: open a target (file, app bundle, program, website), record hypotheses, findings and unknowns backed by evidence, and write reports. Its toolsets cover native programs, Apple and Android apps, .NET, Java, Electron and JavaScript, websites, file formats, databases, connected phones and Frida instrumentation.

## Modes

- **Clean room** (default): nothing inside a target is read: no code, no files, no page source. Observable behavior and metadata only. `core_target_open` is refused in this mode.
- **Deep mode**: tools may read a target's code, files and page source. The user turns it on in the CraftKit config: `{"apps": {"craft-anything": {"extraArgs": ["--deep"]}}}`, then `craft_session {app: "craft-anything", action: "restart"}`. Use it only on things the user owns or may study.

## Start

1. `craft_tools {app: "craft-anything"}`, then `core_session_show` and `core_investigation_show`.
2. `core_brief_write {question, purpose, targets, constraints, done_when}` before the first analysis of a new question.
3. Open the target (Deep mode): `core_target_open {path}` with an absolute path.
4. Only the Essentials toolset is listed at first. `list_toolsets`, then `enable_toolset {toolset}`: `native`, `apple`, `formats`, `managed`, `android`, `java`, `adb`, `browser`, `javascript`, `runtime`, `frida`, `application`, `database`, `projects`, `setup`, `build`. Then `craft_tools {app: "craft-anything"}` again to see the new tools.

## Work with evidence

- `core_hypothesis_record {claim, prediction}` → test it → `core_hypothesis_update {status, add_supporting_evidence_ids | add_contradicting_evidence_ids}`.
- `core_finding_record {statement, evidence_ids, confidence}` for what the evidence shows.
- `core_unknown_add {question, severity}` for what is still open; `core_unknown_verify` when resolved.
- `core_evidence_show`, `core_evidence_browse`, `core_journal_read` to review.
- `core_report_write {format: md|html, path}` or `core_report_save {path, text}` at the end; `core_handoff_write` for the next session.

Workflow prompts: `craft_prompt {app: "craft-anything"}` lists `core_feature_explain`, `app_graphs_compare`, `app_rebuild_claim_check`, `native_crash_explain` and more.

## Rules

- Report what the evidence supports, with confidence levels. Never present a hypothesis as a finding.
- Rebuilds are clean-room reimplementations: learn the behavior, then write new code. Don't copy protected code, assets or branding.
- Tools that run code or change a device ask first (the server's own approval step, `core_action_approve`). Pass through to the user; never approve on their behalf.

## CLI one-shots

- `["triage", "C:/…/file.bin"]`: a first look at a file
- `["capabilities"]`: toolsets, engines and what this install can do; `["doctor"]` checks engines and AI backends
- `["report", "--html", …]`: write a report from a project's findings

## Reference

Load only what the task needs:

- [references/tools.md](references/tools.md): every MCP tool with its parameters, plus Craft Anything's own server instructions. Read it when a call fails on its arguments or you need a tool this page does not cover.
- [references/commands.md](references/commands.md): all 323 engine commands with their parameters, grouped by menu. Search it for a command id before guessing one. It covers the tools of every toolset, enabled or not.
- [references/cli.md](references/cli.md): the CLI subcommands for `craft_cli` one-shot jobs.

These files are generated from Craft Anything itself by `craftkit sync`; rerun it after updating the app.
