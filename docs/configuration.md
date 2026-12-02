# Configuration

CraftKit works with no configuration. Everything below is optional.

## The config file

`~/.craftkit/config.json` (or the path in `CRAFTKIT_CONFIG`). Every key is optional:

```json
{
  "workspace": "~/CraftKit",
  "readRoots": ["~/Pictures/references", "D:/Footage"],
  "writeRoots": ["D:/Renders"],
  "mediaFolders": true,
  "useProjectDir": true,
  "useClientRoots": true,
  "installRoots": ["D:/Apps"],
  "author": "Claude",
  "callTimeoutSec": 600,
  "apps": {
    "lightcraft": { "extraArgs": ["--library", "D:/Photos/LightCraft"] },
    "mailcraft": { "extraArgs": ["--file", "C:/Users/me/Mail/work.mailcraft"] },
    "craft-anything": { "extraArgs": ["--deep"] },
    "cadcraft": { "cli": "D:/Tools/CADCraft/cadcraft-cli.exe" },
    "materialcraft": { "disabled": true }
  }
}
```

| Key | Meaning |
|---|---|
| `workspace` | A shared folder the apps may read and write. Created when missing. Default `~/CraftKit`. |
| `readRoots` / `writeRoots` | Extra folders. Apps that take several folders get them all; apps that take one folder use the primary folder only (see below). |
| `mediaFolders` | Also let the apps read `~/Pictures`, `~/Videos` (`~/Movies` on macOS) and `~/Music`. Default `true`. |
| `useProjectDir` | Grant the folder Claude is working in (see [the project folder](#the-project-folder)). Default `true`. |
| `useClientRoots` | Take that folder from the MCP roots the client reports. Default `true`. Turn it off to pin the folder with `CRAFTKIT_PROJECT_DIR` even when the client reports roots. |
| `installRoots` | Extra folders to search for Craft apps. |
| `author` | The name WordCraft gives tracked changes and comments. Default `Claude`. |
| `callTimeoutSec` | Default time limit for one tool call. Default 600. |
| `apps.<id>.cli` | Full path of one app's CLI, when it is installed somewhere unusual. |
| `apps.<id>.extraArgs` | Extra flags for that app's MCP server (after `mcp`). |
| `apps.<id>.env` | Extra environment variables for that app's server. |
| `apps.<id>.disabled` | Leave the app out. |

After editing the file, `craft_session {app, action: "restart"}` makes a running session pick it up. A new Claude session always does.

## Environment variables

They win over the file.

| Variable | Meaning |
|---|---|
| `CRAFTKIT_CONFIG` | Path of the config file |
| `CRAFTKIT_WORKSPACE` | The workspace folder |
| `CRAFTKIT_READ_ROOTS`, `CRAFTKIT_WRITE_ROOTS` | Extra folders, separated by `;` on Windows and `:` elsewhere |
| `CRAFTKIT_PROJECT_DIR` | The project folder, used when the client reports no usable MCP roots. `CLAUDE_PROJECT_DIR` is next, then the folder CraftKit was started in |
| `CRAFTKIT_NO_PROJECT_DIR=1` | Never grant the project folder |
| `CRAFTKIT_NO_CLIENT_ROOTS=1` | Ignore the client's MCP roots |
| `CRAFTKIT_NO_MEDIA_FOLDERS=1` | Do not grant the media folders |
| `CRAFTKIT_APPS=photocraft,deckcraft` | Only these apps |
| `CRAFTKIT_DISABLE=mailcraft` | Leave these apps out |
| `CRAFTKIT_<APP>_CLI` | Full path of one app's CLI, for example `CRAFTKIT_PHOTOCRAFT_CLI` or `CRAFTKIT_CRAFT_ANYTHING_CLI` |
| `CRAFTKIT_INSTALL_ROOT` | Extra folders to search for apps |
| `CRAFTKIT_AUTHOR`, `CRAFTKIT_CALL_TIMEOUT_SEC` | As in the file |
| `CRAFTKIT_STATE_DIR` | Where CraftKit keeps live-mode tokens (default `~/.craftkit`) |

## Folders and sandboxing

Each Craft app's MCP server can be confined to folders: its commands read only inside read roots and write only inside write roots. CraftKit picks them like this:

- Primary folder: the project folder when there is a safe one, else the workspace. A project folder is refused when it is a drive or filesystem root, the home folder itself, or inside a system or program folder (Windows, Program Files, `/usr`, `/System`…). `craft_apps` and `craftkit roots` show the result.
- Write roots: the primary folder, any other project folders, the workspace, and `writeRoots`.
- Read roots: the write roots, `readRoots`, and the media folders.

### The project folder

CraftKit takes the project folder from the first source that offers a safe one:

1. The MCP roots the client reports. When the client declares the `roots` capability, the gateway asks for `roots/list` after `initialize` and asks again whenever the client sends `notifications/roots/list_changed`. Claude Code reports the folder the session was opened in. When a client reports several folders, all the safe ones are granted and the first is the primary folder. The Claude desktop app's own copy of CraftKit would receive every open Code session's folder this way, so `setup --desktop` registers it as `craftkit-desktop` with `CRAFTKIT_NO_PROJECT_DIR=1` and denies it in Claude Code ([install](install.md#the-claude-desktop-app-chat-cowork-and-code)).
2. `CRAFTKIT_PROJECT_DIR`, then `CLAUDE_PROJECT_DIR`.
3. The folder CraftKit was started in. Some clients start MCP servers in a system folder (the Claude desktop app on Windows uses `C:\Windows\System32`), which is always refused.

If a source offers only refused folders, CraftKit moves on to the next one, and `craft_apps` notes why each folder was refused. It also names the MCP client and whether that client reports roots.

The folders are worked out before each tool call, so an app's server starts with the folders the client reported, even if the call arrives before the roots do. When the roots change, app servers that are already running keep their old folders until `craft_session {app, action: "restart"}`; `craft_apps` lists them.

### How each app takes folders

The apps take folders in different ways, and CraftKit adapts:

| Style | Apps | What they get |
|---|---|---|
| several read and write roots | DeckCraft, DesignCraft, EffectCraft, FigCraft, SoundCraft, VectorCraft | all read roots, all write roots |
| several read roots, one write root | AniCraft, PhotoCraft, MaterialCraft, TextureCraft | all read roots; the primary folder for writing |
| one folder | PdfCraft, WordCraft, CADCraft | the primary folder only |
| allowed paths | SolidCraft | the write roots |
| files folder | MailCraft | the primary folder |
| none | FilmCraft, GridCraft, LightCraft, Craft Anything | unconfined; in Claude Code, CraftKit's guard hook asks before they touch paths outside the granted folders (Claude Desktop's Chat and Cowork run no hooks) |

## Where things are kept

- `~/.craftkit/config.json`: the config file.
- `~/.craftkit/tokens/`: control tokens for live mode (PhotoCraft).
- `<workspace>/.craftkit/journal.jsonl`: one line per tool call (app, tool, a short form of the arguments, success, time), for debugging and reproducing work.
