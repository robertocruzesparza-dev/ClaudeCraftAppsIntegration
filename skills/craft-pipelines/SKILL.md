---
name: craft-pipelines
description: "Sequences several Craft apps for one deliverable and hands files between them through the primary folder: brand kits, data reports, promo videos, 3D assets, photo campaigns and UI designs turned into pitches. Use when one request needs two or more Craft apps, such as a logo plus social images plus a deck, a spreadsheet chart inside a PDF report, or an animated title edited into a video with music. Do NOT use when one app covers the whole job (use that app's skill)."
compatibility: "Needs the CraftKit MCP server (the craftkit plugin, or node bin/craftkit.mjs mcp from robertocruzesparza-dev/ClaudeCraftAppsIntegration) and at least one Craft app installed. Works in Claude Code and Claude Desktop; not in claude.ai on the web, which cannot reach local apps."
metadata:
  version: "0.2.0"
  repo: "robertocruzesparza-dev/ClaudeCraftAppsIntegration"
---

# Craft pipelines

Tools: the CraftKit MCP server (`craftkit:craft_apps`, `craftkit:craft_tools`, `craftkit:craft_call`, `craftkit:craft_cli`, `craftkit:craft_live`, `craftkit:craft_view`).

Each step below runs in one app and hands a file to the next. Hand-offs go through the **primary folder** (absolute paths; MaterialCraft and TextureCraft take relative ones). Load each app's skill as you reach it. Render after every stage, not only at the end: a mistake caught in the logo costs less than one found in the final video.

Plan first. Write the asset list (names, sizes, formats) and the order, then build. Keep one palette and one type family across the whole pipeline, and reuse the exact hex values everywhere.

## Brand kit: logo → social images → slide template

1. **VectorCraft**: logo on a square artboard (`draw_shape`, `pathfinder`, `add_text`). Save `logo.vectorcraft`; export `logo.svg` with `outlineText: true`, then `logo@2x.png` (`scale: 2`) and a 64 px PNG to check legibility.
2. **PhotoCraft**: banners at 1200×630, 1080×1080 and 1500×500. `doc_new`, gradient or photo background, `doc_place {path: logo@2x.png}`, `type.create` for the tagline, `doc_export` PNG for each.
3. **DeckCraft**: `new_presentation {theme}` close to the palette, title slide with `insert_picture {path: logo@2x.png}`, a section header and a content slide as examples. Save `brand-template.pptx`.
4. Contact sheet: render each piece and check that colors and type match.

## Data report: spreadsheet → chart → document → PDF

1. **GridCraft**: data in, formulas, `create_table`, `insert_chart`. `read_range {formatted: true}` for the numbers you will quote. Save `data.xlsx`.
2. Chart image: for the document, build the same chart in **DeckCraft** (`insert_chart` with the values from `read_range`), then `craft_cli deckcraft render deck.deckcraft --slide 0 chart.png --transparent`. Or render the sheet through PDF (see the gridcraft skill).
3. **WordCraft**: write the report (draft in Markdown, `craft_cli wordcraft convert report.md report.docx`, then open and style it). `execute insert.picture {path: chart.png}`, `insert_table` with key figures. Save DOCX and `file.exportPdf`.
4. **PdfCraft**: `craft_cli pdfcraft combine cover.pdf report.pdf appendix.pdf --out final.pdf`; add page numbers (`page_number`) or a footer (`doc_header_footer`); `doc_audit_space` if size matters.

Every number in the text must come from `read_range`, not from memory.

## Promo video: logo → animated title → edit → music → export

1. **VectorCraft**: logo, exported as a PNG with a transparent background (`export {path, scale: 4}`).
2. **EffectCraft**: comp at the target size and fps; `command_run file.import {paths: [logo.png]}`, then `layer.addItem {item}` to put it in the comp; scale and opacity keyframes; title text; `render_preview {times}`; save, then `craft_cli effectcraft render --project … --comp … --out intro.mp4 --format h264`.
3. **SoundCraft**: music bed or voiceover. Import, `mix.insert` EQ and compressor, `maximizer` on the master, `bounce_mix {path: music.wav}`. Aim for about −14 LUFS for the web.
4. **FilmCraft**: `file.newSequence` (same size and fps as the intro), `media_import` intro, footage and `music.wav`, `timeline.place` in order (audio on A1), `sequence.applyVideoTransition` between clips, `graphics.newText` for lower thirds, `captions.add` if needed, then `file.exportMedia {path: promo.mp4, format: "h264", wait: true, loudnessLufs: -14}`.
5. Verify: `craft_cli filmcraft probe promo.mp4` (duration, size, fps, audio stream), and `render_preview` at a few times.

AniCraft replaces step 2 for drawn character animation (`file.export_video`, or a PNG sequence imported into FilmCraft).

## 3D asset: part → textures → render

1. **SolidCraft**: model the part (batch, measure, `file.save part.sc`), `file.export {path: part.obj, format: "obj"}`, and a snapshot PNG for review.
2. **MaterialCraft** (optional): a tileable material, `outputs_export {dir: "material"}`.
3. **TextureCraft**: `mesh_import {path: "part.obj"}`, `bake`, fill layers (`layer.add.fill`) or smart materials, `paint_stroke` details, `viewport_render {samples: 64}` turntable angles (yaw 0/90/180/270), `textures_export {dir: "textures"}`.
4. Hand-off sheet: renders plus the map list from `textures_export`.

## Photo campaign: develop → composite → layout

1. **LightCraft**: `import` the shoot, develop one hero image (`set_develop`, masks), `develop.copy` / `develop.paste` to the rest, `export {dir, longEdge: 3000, format: "tif"}`.
2. **PhotoCraft**: composite the hero (`doc_open`, adjustment layers, type), save PSD, export PNG.
3. **DesignCraft**: flyer or catalog page: `place_image`, swatches from the palette, `type.char` styles, `file.exportPdf`; `craft_cli designcraft validate-pdf flyer.pdf --standard x4` before print.

## UI design → pitch

1. **FigCraft**: `craft_prompt {app: "figcraft", name: "landing_page"}` or `mobile_screen`; build with components; `design.audit` then `design.fix`; `export {format: "png", ids, scale: 2}` per screen.
2. **DeckCraft**: one slide per screen with `insert_picture`, a title stating the benefit, and speaker notes. Export PDF.

## Technical drawing → document

**CADCraft** `save {path: plan.pdf}` or `plan.svg` → **DesignCraft** `place_image` (or WordCraft `insert.picture` from a PNG via `craft_cli cadcraft convert plan.dxf plan.png`).

## Checks that apply to every pipeline

- Same hex values in every app; write them down at the start.
- Every exported file opened or probed once: `craft_view` (images), `craft_cli <app> info` (documents), `craft_cli filmcraft probe` (media), `craft_cli pdfcraft info` (PDF).
- Native sources saved next to the exports (`.vectorcraft`, `.psd`, `.ecproj`, `.fcproj`, `.scraft`, `.sc`, `.tcraft`), so the user can keep editing.
- A short list for the user at the end: what was made, where it is, and anything you could not verify.
