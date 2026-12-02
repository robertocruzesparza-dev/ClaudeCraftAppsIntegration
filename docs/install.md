# Installing, updating and removing CraftKit

## Before you start

1. **Node.js 18 or newer.** Check with `node --version`. Install the LTS version from [nodejs.org](https://nodejs.org), or `winget install OpenJS.NodeJS.LTS` on Windows, or `brew install node` on macOS.
2. **A Claude client.** Claude Code (the `claude` command) or Claude Desktop. Any other MCP client works too, without the skills and hooks.
3. **Craft apps.** Install the ones you want from [getartcraft.com/apps](https://getartcraft.com/apps), or through the ArtCraft Launcher. CraftKit looks for them in the usual places:
   - Windows: `C:\Program Files\ArtCraft\<App>\`, `C:\Program Files\<App>\`, `%LOCALAPPDATA%\Programs\…`
   - macOS: `/Applications/<App>.app` and `~/Applications`, plus any `<app>-cli` on your PATH
   - Linux: `/opt/<app>`, `/usr/lib/<app>`, `~/.local/…`, plus any `<app>-cli` on your PATH

   An app somewhere else: set `CRAFTKIT_<APP>_CLI` to its CLI's full path (for example `CRAFTKIT_PHOTOCRAFT_CLI`), or add `"apps": {"photocraft": {"cli": "…"}}` to `~/.craftkit/config.json`.

## Install

### The installer (Windows, macOS, Linux)

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.ps1 | iex
```

macOS or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.sh | bash
```

What it does:

- **Claude Code** (when the `claude` command exists): adds this repository as a plugin marketplace named `craftkit` and installs the `craftkit@craftkit` plugin. If either is already there, it updates them instead. When the Claude desktop app is installed too, it also registers CraftKit as a user MCP server and adds the guard hook to `~/.claude/settings.json`, because the desktop app's Code tab does not load plugins installed with the `claude` command ([why](#the-claude-desktop-app-chat-cowork-and-code)).
- **Claude Desktop** (when its config folder exists; on Windows that includes the Microsoft Store build): downloads CraftKit to `~/.craftkit/app` (with git when available, else a zip), registers it as `craftkit-desktop` in Claude Desktop's config with the full path to your Node (after backing the config up), denies `craftkit-desktop` in Claude Code's settings, and builds the skill zips in `~/.craftkit/app/dist/skills`.
- Lists the Craft apps it can find.

Options:

| Windows | macOS / Linux | Effect |
|---|---|---|
| `-Target ClaudeCode` | `--claude-code` | Claude Code only |
| `-Target Desktop` | `--desktop` | Claude Desktop only |
| `-Target Both` | `--both` | both, even if one was not detected |
| `-Dir <folder>` | `--dir <folder>` | where Claude Desktop's copy lives |
| `-Uninstall` | `--uninstall` | remove instead |

With `irm … | iex` you cannot pass options; use `& ([scriptblock]::Create((irm <url>))) -Target Desktop`, or set `CRAFTKIT_TARGET=Desktop` first. With curl: `curl -fsSL <url> | bash -s -- --desktop`.

### Claude Code by hand

```
/plugin marketplace add robertocruzesparza-dev/ClaudeCraftAppsIntegration
/plugin install craftkit@craftkit
```

Or from a terminal: `claude plugin marketplace add robertocruzesparza-dev/ClaudeCraftAppsIntegration` and `claude plugin install craftkit@craftkit`. Start a new session afterwards.

From a local clone (for development): `claude plugin marketplace add /path/to/clone`, or run one session with `claude --plugin-dir /path/to/clone`.

### Claude Desktop by hand

```sh
git clone https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration
cd ClaudeCraftAppsIntegration
node bin/craftkit.mjs setup --desktop
node bin/craftkit.mjs pack-skills
```

Quit Claude Desktop completely and start it again (on Windows, right-click the tray icon › Quit: closing the window leaves it running). Upload `dist/skills/craftkit.zip` and the zips for the apps you use under Settings › Capabilities › Skills. Each [release](https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/releases) has the same zips.

Skills in Claude Desktop work only with the local `craftkit-desktop` server registered above; claude.ai on the web and the mobile apps cannot reach apps on your computer.

On Windows, `setup --desktop` finds the config of either build: `%APPDATA%\Claude\` for the installer build, `%LOCALAPPDATA%\Claude-Data\claude_<id>\` or `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\` for the Microsoft Store build. It prints the file it changed.

### The Claude desktop app: Chat, Cowork and Code

The desktop app has three places where Claude works, and they get CraftKit in different ways:

| Where | Registered with | Copies | Folders |
|---|---|---|---|
| Code tab, the terminal `claude` command, IDE extensions | `setup --claude-code`: the `craftkit` server in Claude Code's user config, plus the guard hook | one per session | that session's folder and `~/CraftKit` |
| Chat and Cowork | `setup --desktop`: `craftkit-desktop` in the desktop config | one for the whole app | `~/CraftKit` only |
| claude.ai on the web, the mobile apps | not possible: they cannot reach apps on your computer | | |

Run both commands if you use both sides. The installer does this when it finds the desktop app and the `claude` command.

Why the desktop entry has its own name: the desktop app hands the servers in its own config to every Code session, under the same name, as one shared copy. That copy receives the folder of every open session as its MCP roots. An entry called `craftkit` used to take the place of the copy Claude Code starts for each session, so with two projects open, both worked in the first one's folder and each could write into the other's. Now `setup --desktop`:

- names the entry `craftkit-desktop` (`<app>-desktop` with `--direct`) and replaces an older `craftkit` entry;
- starts it with `CRAFTKIT_NO_PROJECT_DIR=1`, so it works only in `~/CraftKit`;
- adds `mcp__craftkit-desktop` to `permissions.deny` in `~/.claude/settings.json`, so Code sessions keep their own copy. The desktop copy still shows as connected in a Code session's server list; its tools are hidden there.

More about the desktop app:

- **The plugin does not load in the Code tab.** The desktop app does not load plugins installed with the `claude` command, so the plugin's server, skills and hooks are missing there. `setup --claude-code` registers the server and adds the guard hook to `~/.claude/settings.json`. Terminal sessions that also have the plugin list CraftKit twice (`plugin:craftkit:craftkit` and `craftkit`); either works.
- **In a Code session, ask for the work, not for `craftkit-desktop`.** It is denied there. If you name it and Claude then switches to `craftkit`, auto mode can read the switch as a way around the deny rule and block it. Ask for the task ("make a slide deck from notes.md") or say "use craftkit".
- **The guard hook runs only in Claude Code.** Chat and Cowork run no hooks, and `craft_apps` there says "no guard hook in this client". FilmCraft, GridCraft, LightCraft and Craft Anything have no sandbox of their own, so approve their calls one at a time instead of choosing "Always allow".
- **Restart properly.** The desktop app reads its config only at start. On Windows, closing the window leaves it running in the tray: right-click the tray icon › Quit, then start it again.
- **Which copy answered.** `craft_apps` reports it. Claude Code's copy shows `MCP client: claude-code` and the session's folder. The desktop copy shows `Project folder: off`.

### Other MCP clients

`node bin/craftkit.mjs setup --print` prints a server entry. Paste it where your client keeps MCP servers. For Claude Code without the plugin (and for the desktop app's Code tab): `node bin/craftkit.mjs setup --claude-code` registers the MCP server and adds the guard hook to `~/.claude/settings.json`. The plugin also gives terminal sessions the skills and slash commands.

## Check it works

- Claude Code: `/craftkit:doctor`.
- Any clone: `node bin/craftkit.mjs doctor --deep` starts every installed app's server and reports which answered.
- Ask Claude: "Which Craft apps do you have?" It should call `craft_apps`.

## Update

- Installer users: run the installer again.
- Claude Code: `claude plugin marketplace update craftkit` then `claude plugin update craftkit@craftkit` (or `/plugin` → update).
- Claude Desktop: `git pull` in the clone (or rerun the installer), quit and restart Claude Desktop, and upload new skill zips if the skills changed. An older setup that registered `craftkit` in the desktop config is fixed by running `node bin/craftkit.mjs setup --desktop` once more.
- After updating the Craft apps themselves: `/craftkit:sync` (or `node bin/craftkit.mjs sync`) regenerates the reference files from the new versions.

## Uninstall

- Installer: rerun it with `-Uninstall` / `--uninstall`.
- Claude Code: `claude plugin uninstall craftkit@craftkit` and `claude plugin marketplace remove craftkit`.
- Claude Code without the plugin: `node bin/craftkit.mjs setup --claude-code --remove` removes the server and the guard hook.
- Claude Desktop: `node bin/craftkit.mjs setup --desktop --remove` (backs up the config, then removes CraftKit's entries and their deny rules in Claude Code), quit and restart Claude Desktop, and remove the uploaded skills in Settings.
- CraftKit's own data: delete `~/.craftkit` (config, live-mode tokens) and, if you like, the workspace `~/CraftKit` (your outputs are there unless you worked in a project folder).

Nothing in the Craft apps changes when you install or remove CraftKit.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `/craftkit:doctor` says an app is not installed | Check where its `<app>-cli` lives and set `CRAFTKIT_<APP>_CLI`, or add `installRoots` in `~/.craftkit/config.json`. |
| Claude Desktop shows the craftkit server as failed | Usually Node is missing from the GUI's PATH. Rerun `node bin/craftkit.mjs setup --desktop`: it writes the full path to the Node you ran it with. |
| "path … is outside the granted folders" | Save or copy the file into the primary folder that `craft_apps` reports, or add a folder under `readRoots`/`writeRoots` in the config ([configuration](configuration.md)). |
| The project folder is not granted | CraftKit refuses drive roots, your home folder itself and system folders. Open Claude in a real project folder, or work in `~/CraftKit`. `craft_apps` says which folder it was offered and where it came from ([the project folder](configuration.md#the-project-folder)). |
| Code tab of the Claude desktop app: `craft_apps` shows another session's folder, or `C:\Windows\System32` not granted | An older setup registered `craftkit` in the desktop config, and the app's shared copy answers instead of the session's own. Run `node bin/craftkit.mjs setup --desktop` again (it renames the entry to `craftkit-desktop` and denies it in Claude Code), then quit and restart the app ([details](#the-claude-desktop-app-chat-cowork-and-code)). |
| Code tab of the Claude desktop app: no CraftKit, though the plugin is installed | The Code tab does not load plugins installed with the `claude` command. Run `node bin/craftkit.mjs setup --claude-code`. |
| Windows: `setup --desktop` reported success, but Chat has no CraftKit | Check the file it printed. The Microsoft Store build reads `%LOCALAPPDATA%\Claude-Data\claude_<id>\claude_desktop_config.json`, not `%APPDATA%\Claude`. Then quit the app from the tray icon and start it again. |
| Code session: auto mode blocks `craftkit` ("Undermining Oversight") after you asked for `craftkit-desktop` | `craftkit-desktop` is denied in Code on purpose. Ask for the task, or say "use craftkit"; no allow rule is needed. |
| A client that cannot report MCP roots gets no project folder | Set `CRAFTKIT_PROJECT_DIR` in that server's `env`. |
| `claude plugin marketplace add` fails | Check that `git` works and that you can reach github.com. Behind a proxy, clone the repository and add the local folder instead. |
| A tool call times out | Long renders need `timeoutSec` (the skills say where). Raise `callTimeoutSec` in the config for everything. |
| macOS refuses to run an app's CLI | Open the app once from Finder so macOS records it as trusted, then retry. |

Still stuck: open an issue with your `/craftkit:doctor` output (remove anything private).
