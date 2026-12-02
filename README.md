# CraftKit

CraftKit connects Claude to the 19 free, open-source [Craft apps](https://getartcraft.com/apps): image editing, vector art, slides, documents, spreadsheets, page layout, UI design, animation, motion graphics, video, audio, photo development, PDFs, CAD, 3D modeling, texturing, materials, mail and software investigation. Ask for a logo, a pitch deck, a promo video or a 3D-printable bracket, and Claude builds it in the app, looks at the result, fixes what's off, and saves real files: `.psd`, `.pptx`, `.docx`, `.xlsx`, `.svg`, `.mp4`, `.stl` and more.

It is a Claude Code plugin (it works with Claude Desktop and other MCP clients too) made of:

- An MCP gateway with nine tools that reach every app's own MCP server. An app starts only when Claude first uses it, and keeps its open document between calls.
- 21 skills: one router that picks the right app, one per app with tested recipes and gotchas, and one for multi-app pipelines.
- Generated references for every app's tools, its full engine command catalog (about 10,800 commands in all) and its CLI, written from the installed apps by `craftkit sync`.
- Hooks. When a session starts, Claude learns which apps are installed. Before a call runs, a guard asks you if it would overwrite a file, send an email, or reach outside the folders you granted.

CraftKit has no dependencies and needs Node 18 or newer.

> CraftKit is an independent community project. It is not made by or affiliated with the ArtCraft team, and the Craft app names belong to their owners.

## The apps

| App | For | Mirrors |
|---|---|---|
| PhotoCraft | Layered image editing, real PSD files | Photoshop |
| VectorCraft | Logos, icons, illustration, SVG/AI/EPS | Illustrator |
| LightCraft | Raw development, photo looks, HDR and panoramas | Lightroom |
| DeckCraft | Slide decks, PPTX | PowerPoint |
| WordCraft | Documents, DOCX, Markdown and PDF conversion | Word |
| GridCraft | Spreadsheets, formulas, charts, XLSX/CSV | Excel |
| DesignCraft | Page layout, print-ready PDF, EPUB | InDesign |
| FigCraft | UI design, components, prototypes | Figma |
| AniCraft | 2D animation, GIF, Lottie, sprite sheets | Animate |
| EffectCraft | Motion graphics, titles, VFX, video renders | After Effects |
| FilmCraft | Video editing, color, captions, export | Premiere Pro |
| SoundCraft | Multitrack audio, mixing, mastering | Pro Tools |
| PdfCraft | PDF pages, text, OCR, forms, redaction | Acrobat |
| CADCraft | 2D drafting, DXF/DWG | AutoCAD |
| SolidCraft | Parametric 3D parts, STL/STEP | SolidWorks, Fusion |
| TextureCraft | Texture painting on 3D meshes | Substance Painter |
| MaterialCraft | Procedural PBR materials | Substance Designer |
| MailCraft | Mailbox files, calendar, contacts | Outlook |
| Craft Anything | How software works, with evidence | RE workbench |

Install whichever apps you want from [getartcraft.com/apps](https://getartcraft.com/apps). CraftKit finds them.

## Install

You need:

- [Node.js](https://nodejs.org) 18 or newer (`node --version` to check).
- Claude Code or Claude Desktop.
- At least one Craft app from [getartcraft.com/apps](https://getartcraft.com/apps).

### One command

The installer finds Claude Code and Claude Desktop (on Windows, the Microsoft Store build too), sets up whichever you have, and lists the Craft apps it can see. Run it again any time to update.

Windows (PowerShell):

```powershell
irm https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.ps1 | iex
```

macOS or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.sh | bash
```

Prefer to read a script before running it? Download [install.ps1](install.ps1) or [install.sh](install.sh) and run it locally. Both take options for one client only (`-Target Desktop` / `--desktop`, `-Target ClaudeCode` / `--claude-code`) and `-Uninstall` / `--uninstall`.

### Claude Code by hand

Inside Claude Code:

```
/plugin marketplace add robertocruzesparza-dev/ClaudeCraftAppsIntegration
/plugin install craftkit@craftkit
```

Start a new session and run `/craftkit:doctor` to see which apps were found. The plugin brings the MCP server, the skills, the slash commands and the hooks.

### Claude Desktop by hand

```sh
git clone https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration
cd ClaudeCraftAppsIntegration
node bin/craftkit.mjs setup --desktop     # registers craftkit-desktop in claude_desktop_config.json (backed up first)
node bin/craftkit.mjs pack-skills         # writes dist/skills/*.zip
```

Quit Claude Desktop completely and start it again (on Windows: tray icon › Quit), then upload the skill zips under Settings › Capabilities › Skills (`craftkit.zip` first). The zips are also attached to every [release](https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/releases).

`craftkit-desktop` serves the desktop app's Chat and Cowork and works only in `~/CraftKit`. The desktop app's Code tab does not load the plugin, so if you use it, also run `node bin/craftkit.mjs setup --claude-code`: each Code session then gets its own copy with its own project folder. [How the two fit together](docs/install.md#the-claude-desktop-app-chat-cowork-and-code).

### Any other MCP client

`node bin/craftkit.mjs setup --print` prints the server entry for Cursor, VS Code, Windsurf, Codex and others:

```json
{ "mcpServers": { "craftkit": { "command": "node", "args": ["/path/to/ClaudeCraftAppsIntegration/bin/craftkit.mjs", "mcp"] } } }
```

Updating, uninstalling and troubleshooting are in [docs/install.md](docs/install.md).

## Using it

Just ask:

- "Make a logo for a bakery called Crumb, then a 1200×630 social banner and a 5-slide pitch deck with it."
- "Turn `sales.csv` into a workbook with a chart, and write a two-page report with the key numbers as a PDF."
- "Cut a 20-second promo: animated title, my clip `demo.mp4`, the music in `bed.wav`, captions, exported for the web."
- "Model a 60×40×10 mm plate with 6 mm rounded corners and four M3 holes, and give me the STL."
- "Open the slides in DeckCraft so I can watch you work."

Or use the commands: `/craftkit:make <what>`, `/craftkit:live <app>`, `/craftkit:doctor`, `/craftkit:sync`.

### The tools Claude gets

| Tool | What it does |
|---|---|
| `craft_apps` | Installed apps, versions, and the folders the apps may use |
| `craft_tools` | One app's tools with exact schemas and the app's own usage notes |
| `craft_call` | Call any tool of any app; results (images included) come back unchanged |
| `craft_cli` | One-shot jobs: convert, render, info, combine, probe |
| `craft_view` | Look at an exported image |
| `craft_live` | Move an app to its visible window so you can watch and take over |
| `craft_resources`, `craft_prompt` | An app's live resources and ready-made workflow prompts |
| `craft_session` | Stop or restart an app's server |

## Where files go

The apps can only touch folders CraftKit grants:

- the project folder Claude is working in (never a drive root, your home folder itself, or a system folder),
- a workspace, `~/CraftKit` by default,
- read-only: `~/Pictures`, `~/Videos` and `~/Music`.

Add or remove folders in `~/.craftkit/config.json`. See [docs/configuration.md](docs/configuration.md).

## Why a gateway

Registered one by one, the 19 app servers would list about 90,000 tokens of tool schemas and start 19 processes in every session. The gateway lists nine tools (about 2,000 tokens) and starts an app only when it's needed. If your client handles big tool lists well, `node bin/craftkit.mjs setup --claude-code --direct` registers each app separately instead. More in [docs/architecture.md](docs/architecture.md).

## Commands

```sh
node bin/craftkit.mjs doctor --deep   # installed apps, versions, folders; starts each server
node bin/craftkit.mjs apps            # where each app was found
node bin/craftkit.mjs roots           # granted folders
node bin/craftkit.mjs sync            # regenerate skills/*/references after updating apps
node bin/craftkit.mjs live deckcraft  # open an app window with a control port
```

## Tested

Every app has a recipe in `test/e2e/recipes.json` that builds something real through the gateway and checks the image and file it produces. All 19 pass with the versions listed in [CHANGELOG.md](CHANGELOG.md), on Windows 11. macOS and Linux install paths follow the apps' documented packages but have not been tested yet. Reports and fixes are welcome.

```sh
npm test            # unit + gateway protocol
npm run test:e2e    # one recipe per installed app
```

## Contributing

Recipes, gotchas, platform fixes and new apps: see [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/adding-an-app.md](docs/adding-an-app.md). Scenario and trigger evals for every skill are in [evals/](evals/README.md). Security notes are in [SECURITY.md](SECURITY.md); notices for the apps' documentation quoted in the references are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

MIT. The Craft apps have their own licenses (MIT or Apache-2.0, per app).
