<#
.SYNOPSIS
  Install, update or remove CraftKit (Claude tools for the Craft creative apps) on Windows.

.DESCRIPTION
  Claude Code: adds the CraftKit marketplace from GitHub and installs (or updates) the craftkit
  plugin, which brings the MCP gateway, the skills, the slash commands and the hooks.
  Claude Desktop: downloads CraftKit to a folder, registers its MCP server in Claude Desktop's
  config (backing the config up first) and builds skill zips to upload under Settings > Capabilities > Skills.
  Needs Node.js 18 or newer. Run it again at any time to update.

.EXAMPLE
  irm https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.ps1 | iex

.EXAMPLE
  & ([scriptblock]::Create((irm https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.ps1))) -Target Desktop

.PARAMETER Target
  Auto (default: Claude Code when the claude command exists, plus Claude Desktop when it is installed),
  ClaudeCode, Desktop or Both.
.PARAMETER Dir
  Where to keep CraftKit's files for Claude Desktop. Default: $HOME\.craftkit\app
.PARAMETER Uninstall
  Remove the plugin and the Claude Desktop entry instead. Your files and the Craft apps are not touched.
#>
[CmdletBinding()]
param(
    [ValidateSet('Auto', 'ClaudeCode', 'Desktop', 'Both')][string]$Target = $(if ($env:CRAFTKIT_TARGET) { $env:CRAFTKIT_TARGET } else { 'Auto' }),
    [string]$Dir = $(if ($env:CRAFTKIT_DIR) { $env:CRAFTKIT_DIR } else { Join-Path $HOME '.craftkit\app' }),
    [switch]$Uninstall
)

# Everything runs in its own scope, so `irm | iex` leaves the caller's session untouched.
& {
    $ErrorActionPreference = 'Stop'
    $Slug = 'robertocruzesparza-dev/ClaudeCraftAppsIntegration'
    $Plugin = 'craftkit@craftkit'

    function Say($msg) { Write-Host "craftkit: $msg" }
    function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
    # Throw instead of exit: under `irm | iex`, exit would close the whole PowerShell window.
    function Fail($msg) { throw "craftkit: $msg" }

    $hasClaude = Has 'claude'
    # Claude Desktop's data folder: the Microsoft Store build uses %LOCALAPPDATA%\Claude-Data\claude_<id>
    # (older Store builds %LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude), the installer
    # build %APPDATA%\Claude. `craftkit setup --desktop` picks the config file inside the same folders
    # (findDesktopConfig in lib/setup.mjs), so this only decides whether Claude Desktop is here.
    $localAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { Join-Path $HOME 'AppData\Local' }
    $roamingAppData = if ($env:APPDATA) { $env:APPDATA } else { Join-Path $HOME 'AppData\Roaming' }
    $desktopDirs = @(
        (Join-Path $localAppData 'Claude-Data\claude_*'),
        (Join-Path $localAppData 'Packages\Claude_*\LocalCache\Roaming\Claude'),
        (Join-Path $roamingAppData 'Claude')
    )
    $hasDesktop = [bool]($desktopDirs | Where-Object { Test-Path $_ -PathType Container })
    $doCode = $Target -in @('ClaudeCode', 'Both') -or ($Target -eq 'Auto' -and $hasClaude)
    $doDesktop = $Target -in @('Desktop', 'Both') -or ($Target -eq 'Auto' -and $hasDesktop)
    if (-not ($doCode -or $doDesktop)) {
        Say 'found neither Claude Code (the claude command) nor Claude Desktop.'
        Say 'Install one of them first: https://claude.com/download (Desktop) or https://docs.claude.com/claude-code (Code).'
        Fail "see the messages above"
    }

    if ($Uninstall) {
        if ($doCode -and $hasClaude) {
            claude plugin uninstall $Plugin | Out-Host
            claude plugin marketplace remove craftkit | Out-Host
        }
        if ($doDesktop -and (Test-Path (Join-Path $Dir 'bin\craftkit.mjs'))) {
            node (Join-Path $Dir 'bin\craftkit.mjs') setup --desktop --remove
            if ($LASTEXITCODE) { Fail 'could not update the Claude Desktop config (see above).' }
        }
        Say "removed. Delete $Dir and $HOME\.craftkit yourself if you no longer want them."
        return
    }

    # Node.js 18 or newer runs the gateway.
    if (-not (Has 'node')) {
        Say 'Node.js is not installed. Install the LTS version, then run this again:'
        Say '  winget install OpenJS.NodeJS.LTS      (or https://nodejs.org)'
        Fail "see the messages above"
    }
    $major = [int]((node --version) -replace '^v(\d+).*', '$1')
    if ($major -lt 18) { Fail "Node.js $(node --version) is too old; CraftKit needs 18 or newer." }

    if ($doCode) {
        if (-not $hasClaude) { Say 'the claude command was not found; skipping Claude Code.' }
        else {
            $markets = (claude plugin marketplace list) -join "`n"
            if ($markets -match '(?m)^\s*\S*\s*craftkit\s*$') {
                Say 'updating the CraftKit marketplace...'
                claude plugin marketplace update craftkit | Out-Host
                if ($LASTEXITCODE) { Fail 'could not update the marketplace (see above).' }
            } else {
                Say "adding the CraftKit marketplace ($Slug)..."
                claude plugin marketplace add $Slug | Out-Host
                if ($LASTEXITCODE) { Fail 'could not add the marketplace (see above).' }
            }
            $installed = (claude plugin list) -join "`n"
            if ($installed -match [regex]::Escape($Plugin)) {
                Say 'updating the craftkit plugin...'
                claude plugin update $Plugin | Out-Host
                if ($LASTEXITCODE) { Fail 'plugin update failed (see above).' }
            } else {
                Say 'installing the craftkit plugin...'
                claude plugin install $Plugin | Out-Host
                if ($LASTEXITCODE) { Fail 'plugin install failed (see above).' }
            }
            Say 'Claude Code: done. Start a new session and run /craftkit:doctor.'
        }
    }

    if ($doDesktop) {
        if (Has 'git') {
            if (Test-Path (Join-Path $Dir '.git')) { Say "updating $Dir..."; git -C $Dir pull --ff-only | Out-Host }
            else {
                if (Test-Path $Dir) { Remove-Item $Dir -Recurse -Force }
                Say "downloading CraftKit to $Dir..."
                git clone --depth 1 "https://github.com/$Slug.git" $Dir | Out-Host
            }
        } else {
            $zip = Join-Path $env:TEMP 'craftkit-main.zip'
            Say "downloading CraftKit to $Dir..."
            Invoke-WebRequest "https://github.com/$Slug/archive/refs/heads/main.zip" -OutFile $zip -UseBasicParsing
            $tmp = Join-Path $env:TEMP ('craftkit-' + [guid]::NewGuid())
            Expand-Archive $zip $tmp
            if (Test-Path $Dir) { Remove-Item $Dir -Recurse -Force }
            New-Item -ItemType Directory (Split-Path $Dir) -Force | Out-Null
            Move-Item (Get-ChildItem $tmp -Directory | Select-Object -First 1).FullName $Dir
            Remove-Item $zip, $tmp -Recurse -Force -ErrorAction SilentlyContinue
        }
        $cli = Join-Path $Dir 'bin\craftkit.mjs'
        if (-not (Test-Path $cli)) { Fail "download failed: $cli is missing." }
        node $cli setup --desktop
        if ($LASTEXITCODE) { Fail 'could not register CraftKit in Claude Desktop (see above).' }
        node $cli pack-skills (Join-Path $Dir 'dist\skills') | Out-Null
        if ($LASTEXITCODE) { Fail 'could not build the skill zips (see above).' }
        Say "Claude Desktop: restart it, then upload the skill zips from $(Join-Path $Dir 'dist\skills') under Settings > Capabilities > Skills (craftkit.zip first)."
    }

    # Which Craft apps can CraftKit see?
    $doctor = if (Test-Path (Join-Path $Dir 'bin\craftkit.mjs')) { Join-Path $Dir 'bin\craftkit.mjs' } else { $null }
    if ($doctor) { node $doctor apps }
    Say 'Get the Craft apps you want (free) at https://getartcraft.com/apps. CraftKit finds them on its own.'
}
