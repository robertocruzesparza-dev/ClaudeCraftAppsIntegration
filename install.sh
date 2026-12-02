#!/usr/bin/env bash
# Install, update or remove CraftKit (Claude tools for the Craft creative apps) on macOS and Linux.
#
#   curl -fsSL https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.sh | bash
#   curl -fsSL …/install.sh | bash -s -- --desktop        # Claude Desktop only
#   curl -fsSL …/install.sh | bash -s -- --uninstall
#
# Claude Code: adds the CraftKit marketplace from GitHub and installs (or updates) the craftkit plugin
# (MCP gateway, skills, slash commands, hooks); with the Claude desktop app installed too, also a user
# MCP server and the guard hook, because the desktop app's Code tab does not load that plugin.
# Claude Desktop: downloads CraftKit to a folder, registers it as craftkit-desktop for Chat and Cowork
# (config backed up first; no project folder; denied in Claude Code) and builds skill zips.
# Needs Node.js 18 or newer. Run it again at any time to update.
#
# Options: --claude-code  --desktop  --both  --dir DIR (default ~/.craftkit/app)  --uninstall

set -euo pipefail

SLUG="robertocruzesparza-dev/ClaudeCraftAppsIntegration"
PLUGIN="craftkit@craftkit"
TARGET="${CRAFTKIT_TARGET:-auto}"
DIR="${CRAFTKIT_DIR:-$HOME/.craftkit/app}"
UNINSTALL=0

while [ $# -gt 0 ]; do
  case "$1" in
    --claude-code) TARGET=code ;;
    --desktop) TARGET=desktop ;;
    --both) TARGET=both ;;
    --dir) DIR="$2"; shift ;;
    --uninstall) UNINSTALL=1 ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) echo "craftkit: unknown option $1" >&2; exit 2 ;;
  esac
  shift
done

say() { echo "craftkit: $*"; }
has() { command -v "$1" >/dev/null 2>&1; }

case "$(uname -s)" in
  Darwin) DESKTOP_DIR="$HOME/Library/Application Support/Claude" ;;
  *) DESKTOP_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/Claude" ;;
esac

HAS_CLAUDE=0; has claude && HAS_CLAUDE=1
HAS_DESKTOP=0; [ -d "$DESKTOP_DIR" ] && HAS_DESKTOP=1
DO_CODE=0; DO_DESKTOP=0
case "$TARGET" in
  code) DO_CODE=1 ;;
  desktop) DO_DESKTOP=1 ;;
  both) DO_CODE=1; DO_DESKTOP=1 ;;
  *) DO_CODE=$HAS_CLAUDE; DO_DESKTOP=$HAS_DESKTOP ;;
esac
if [ "$DO_CODE" = 0 ] && [ "$DO_DESKTOP" = 0 ]; then
  say "found neither Claude Code (the claude command) nor Claude Desktop."
  say "Install one first: https://claude.com/download (Desktop) or https://docs.claude.com/claude-code (Code)."
  exit 1
fi

if [ "$UNINSTALL" = 1 ]; then
  if [ "$DO_CODE" = 1 ] && [ "$HAS_CLAUDE" = 1 ]; then
    claude plugin uninstall "$PLUGIN" || true
    claude plugin marketplace remove craftkit || true
    if [ -f "$DIR/bin/craftkit.mjs" ]; then node "$DIR/bin/craftkit.mjs" setup --claude-code --remove || true; fi
  fi
  if [ "$DO_DESKTOP" = 1 ] && [ -f "$DIR/bin/craftkit.mjs" ]; then
    node "$DIR/bin/craftkit.mjs" setup --desktop --remove
  fi
  say "removed. Delete $DIR and ~/.craftkit yourself if you no longer want them."
  exit 0
fi

if ! has node; then
  say "Node.js is not installed. Install the LTS version (https://nodejs.org, or: brew install node / your package manager), then run this again."
  exit 1
fi
MAJOR="$(node --version | sed -E 's/^v([0-9]+).*/\1/')"
if [ "$MAJOR" -lt 18 ]; then say "Node.js $(node --version) is too old; CraftKit needs 18 or newer."; exit 1; fi

# CraftKit's own copy in $DIR: Claude Desktop runs it, and so does Claude Code's user MCP server.
# Downloaded or updated once per run.
GOT_COPY=0
get_copy() {
  [ "$GOT_COPY" = 1 ] && return 0
  if has git; then
    if [ -d "$DIR/.git" ]; then
      say "updating $DIR..."; git -C "$DIR" pull --ff-only
    else
      rm -rf "$DIR"; mkdir -p "$(dirname "$DIR")"
      say "downloading CraftKit to $DIR..."
      git clone --depth 1 "https://github.com/$SLUG.git" "$DIR"
    fi
  else
    TMP="$(mktemp -d)"
    say "downloading CraftKit to $DIR..."
    curl -fsSL "https://github.com/$SLUG/archive/refs/heads/main.tar.gz" | tar -xz -C "$TMP"
    rm -rf "$DIR"; mkdir -p "$(dirname "$DIR")"
    mv "$TMP"/*/ "$DIR"; rm -rf "$TMP"
  fi
  [ -f "$DIR/bin/craftkit.mjs" ] || { say "download failed: $DIR/bin/craftkit.mjs is missing."; exit 1; }
  GOT_COPY=1
}

if [ "$DO_CODE" = 1 ]; then
  if [ "$HAS_CLAUDE" = 0 ]; then
    say "the claude command was not found; skipping Claude Code."
  else
    if claude plugin marketplace list 2>/dev/null | grep -Eq '^[[:space:]]*[^[:space:]]*[[:space:]]*craftkit[[:space:]]*$'; then
      say "updating the CraftKit marketplace..."
      claude plugin marketplace update craftkit
    else
      say "adding the CraftKit marketplace ($SLUG)..."
      claude plugin marketplace add "$SLUG"
    fi
    if claude plugin list 2>/dev/null | grep -q "$PLUGIN"; then
      say "updating the craftkit plugin..."
      claude plugin update "$PLUGIN"
    else
      say "installing the craftkit plugin..."
      claude plugin install "$PLUGIN"
    fi
    if [ "$HAS_DESKTOP" = 1 ]; then
      say "the Claude desktop app is here too. Its Code tab does not load plugins installed with the claude command, so CraftKit is also registered as a user MCP server, with its guard hook."
      get_copy
      node "$DIR/bin/craftkit.mjs" setup --claude-code
    fi
    say "Claude Code: done. Start a new session and run /craftkit:doctor."
  fi
fi

if [ "$DO_DESKTOP" = 1 ]; then
  get_copy
  node "$DIR/bin/craftkit.mjs" setup --desktop
  node "$DIR/bin/craftkit.mjs" pack-skills "$DIR/dist/skills" >/dev/null
  say "Claude Desktop: quit it completely (Claude > Quit) and start it again, then upload the skill zips from $DIR/dist/skills under Settings > Capabilities > Skills (craftkit.zip first)."
fi

if [ -f "$DIR/bin/craftkit.mjs" ]; then node "$DIR/bin/craftkit.mjs" apps; fi
say "Get the Craft apps you want (free) at https://getartcraft.com/apps. CraftKit finds them on its own."
