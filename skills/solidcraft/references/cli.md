# SolidCraft command line (solidcraft-cli)

Run these through CraftKit with `craft_cli {app: "solidcraft", args: [...]}`. Relative paths resolve in the primary folder.

## Overview

```text
usage:
  solidcraft-cli run <script.json|-|design.sc|part.step> [--in design.sc|part.step] [--out FILE]... [--save FILE] [--quiet] [--results] [--timings] [--profile] [--profile-out trace.json] [--json-out FILE] [--allow-errors] [--validation each_step|each_feature|off]
                     [--param-check off|warn|strict] [--quality standard|fine|finest | --chord MM] [--script-relative]
                     [--param NAME=EXPR]... [--params-file FILE.json]
  solidcraft-cli run --in <design.sc|part.step> [--out FILE]...
      (a timeline feature that fails fails the run and nothing is written; --allow-errors writes anyway)
      (a step of the script that fails stops the run, with --allow-errors too: nothing is written, and --results
       gives {results: those of the steps before it, error: {step, command, error}}, to --json-out FILE as well)
      (-: read the command script or recipe as JSON from stdin)
      (--quality: how closely an STL, OBJ or 3MF --out follows curved faces, as file.export's quality: a chord of
       2e-4, 5e-5 or 1e-5 of each body's size, never under 1 µm, default standard)
      (--chord MM: instead of --quality, one chord tolerance in mm (0.001 to 1000) for every body in a mesh --out;
       refused with --quality)
      (--validation: when SMLib's full check runs on the features computed (diagnostics.validation), default each_feature)
      (--param-check checks each step against its command's contract: warn reports on stderr, strict stops the run)
      (--param NAME=EXPR sets an existing parameter as parameters.change does, before the script's own commands run and without
       touching the file; repeat it to set several, applied in the order given. --params-file FILE.json holds {"NAME": "EXPR", ...},
       applied before any --param. The first step that sets a parameter the script adds itself (parameters.add) takes the value
       given instead, so a script can be a template; its later parameters.change steps still apply. A script given as --in is
       refused. An unknown name, a missing `=` or a bad expression fails the run. Also taken by eval and snapshot)
      (--script-relative runs command file paths from the positional script's folder; command-line file paths
       stay relative to the caller's folder, which remains the default for scripts without this option)
      (--timings prints {timings: [{index, command, ms}], total_ms} for a script, with --results its results too;
       --profile adds each command's profile: {boolean_ms, tessellate_ms, other_ms}, the kernel's share)
      (--profile also records where the time goes, SMLib's calls, kernel operations, features, commands and import stages,
       and prints the table to stderr: count, total, self time and longest per span; --profile-out FILE writes the spans
       as a Chrome trace for chrome://tracing or ui.perfetto.dev; SOLIDCRAFT_PROFILE=1 does the same for any command)
  solidcraft-cli eval <script.json|design.sc|part.step> [--in design.sc|part.step] [--json-out FILE] [--allow-errors] [--quiet] [--profile] [--profile-out trace.json] [--validation each_step|each_feature|off]     (alias: inspect)
  solidcraft-cli eval --in <script.json|design.sc|part.step> [--json-out FILE]
      (with both inputs, runs the positional script on --in before measuring; does not automatically save the modified design)
      (--json-out FILE writes the JSON that run (with --results, else the measurement) and eval print to FILE instead of stdout,
       as plain UTF-8: a shell's > can re-encode it, e.g. Windows PowerShell adds a byte-order mark)
      (--profile, --profile-out and --validation as for run; --quiet prints no report to stdout, as for run: the exit status
       still says whether a feature failed, and a --json-out file is still written)
  solidcraft-cli check <design.sc|script.json> [--drawing ID|NAME] [--sheet ID|NAME] [--json-out FILE]
      (Check Drawing, drawing.check, on each drawing of the design, or the one --drawing names, by id or name: prints
       {drawings: [{id, name, check: drawing.check's reply}], findings: the total}, or writes it to --json-out FILE;
       --sheet checks that sheet only; exits with 1 when anything is found, after the report, and on an error, with none)
  solidcraft-cli script <design.sc|script.json> [--out script.json]
      (the design's history as a command script that eval and run replay)
  solidcraft-cli textconv <design.sc|design.json|drawing.scdwg>
      (prints a design or drawing file as text for git diff. A container's container.json comes first on one line, then
       its design or drawing, laid out as a .json save lays it out. Then each other file it holds gets one line with its
       size and SHA-256. The model cache, the preview and plugin caches are left out, since a save or a plugin writes them afresh. A file it cannot show prints
       one line with its size and SHA-256 and still exits 0. The user guide's Designs in Git section has the git setup.)
  solidcraft-cli export-snapshot <design.sc> --out snapshot.json [--param NAME=VALUE]... [--tolerance MM | --relative-tolerance SHARE] [--body NAME]... [--suppress ID]... [--edits edits.json] [--record]
      (the design evaluated at the parameter values given, as the exchange snapshot analysis tools read: parameters, materials,
       a welded mesh per body with named, typed faces, edges and corners, and the feature timeline; docs/formats/exchange-snapshot.md.
       --suppress F<ID> rebuilds without that feature; --edits applies a JSON array of edits (suppress, partition, split_face) after it. VALUE is a number in the parameter's
       own unit or an expression (`3 cm`, `width / 2`); --tolerance is the chord tolerance in mm, --relative-tolerance a share
       of each body's size (default 2e-4); --body keeps only the bodies named; --record adds each body's exact B-rep; the JSON is the same bytes for the same input)
  solidcraft-cli bench-open <design.sc | part.step> [--parse-only] [--save OUT.sc] [--display LEVEL [--edit NAME EXPR]] [--ops script.json] [--profile] [--profile-out trace.json]
      (--profile and --profile-out as for run)
      (--ops: after opening, run each command of the script and undo it, timing the command, the
       evaluations it caused and the view it leaves: placing and meshing what changed)
  solidcraft-cli bench-agent [--scale F] [--save design.sc] [--script-out script.json]
  solidcraft-cli bench-assistant --connect 127.0.0.1:PORT [--token T] --base-url URL --model NAME [--tasks 1,2,5] [--repeat N] [--timeout-s 300] [--json out.json] [--markdown out.md]
  solidcraft-cli snapshot <script.json|design> [--in design.sc|part.step] --out shot.png [--width W] [--height H] [--view NAME | --camera JSON] [--no-grid] [--no-axes] [--transparent]
      [--body NAME:opacity=0.3,color=#rrggbb]... [--tool NAME]... [--section z=27] [--quality coarse|normal|fine|ultra]
      [--param NAME=EXPR]... [--params-file FILE.json]
  solidcraft-cli snapshot --in <design.sc|part.step> --out shot.png ...
      (as with run, --in starts from a design and the script runs on top of it; an option snapshot doesn't take is an error;
       --param NAME=EXPR and --params-file FILE.json override existing parameters of the design before any script runs, without
       touching the file, as in run and eval;
       --view: iso, front, back, top, bottom, left, right, or the name of a view saved in the design with view.save;
       --camera: {target: [x,y,z], yaw, pitch, distance, fov?} in mm and radians, as the MCP screenshot takes it (docs/mcp.md);
       --no-grid and --no-axes leave the ground grid (on Z 0) and the origin's axes out of the picture;
       --transparent: a transparent background instead of the gradient: alpha 0 where nothing is drawn,
         the model opaque, its anti-aliased edges and see-through bodies partly so; drawn twice (over black
         and over white), so it takes about twice as long; the grid and the axes stay unless left out;
       --body: how one body is drawn, as appearance.assign takes it: opacity 0-1 (below 1 is see-through, so what is inside
         it shows) and color #rrggbb, either or both, once per body;
       --tool: draw this body solid in the tool colour and every other body see-through, so a cut's or a join's tool body
         is visible inside the material it meets; a later --body overrides it;
       --section: cut the model as inspect.section does, so the inside shows: z=27 (the plane through that world
         coordinate, keeping the smaller side), add ,flip to keep the other side, or XY, XZ, YZ, or its own JSON;
       --quality: the display quality the bodies are meshed at, as the app's setting (default normal))
  solidcraft-cli render <script.json|design> --out image.png [--setup NAME] [--width W] [--height H] [--transparent] [--overwrite] [--timeout SECONDS]
      [--progressive] [--samples N] [--max-depth N] [--seed N] [--exposure EV] [--lighting FILE.json] [--environment FILE.json] [--tone-map reinhard|aces_fitted] [--legacy-memory-admission]
      --legacy-memory-admission skips available-RAM checks; fixed shared/host budgets and allocation limits still apply.
  solidcraft-cli exec [--in design.sc|part.step] [--save FILE] <command> [json-params]
      (runs one command on an empty design or on --in; --save writes the resulting design)
  solidcraft-cli commands [FILTER] [--schemas] | --id COMMAND
      (the command registry as JSON; FILTER keeps the commands whose id contains it, in any case, e.g. `commands config`;
       --schemas adds each command's input and output JSON Schemas (`input`, `output`; null for a command without one yet),
         for generating bindings: the output depends only on the build, so the same build always prints the same bytes;
       --id COMMAND prints that one command's documentation and its input and output schemas, as MCP's describe_command does)
  solidcraft-cli recipe <recipe.json>
  solidcraft-cli oracle <case-dir>... [--json]
  solidcraft-cli kernel-cases <case-dir>... [--json] [--dumps=DIR] [--export=DIR] [--validation=each_step|each_feature|off]
      (the kernel regression rig, tests/kernel-cases, on SMLib; --dumps: each case's
       failing SMLib calls leave their inputs for replay in DIR/<area>-<case>; --export: each case's
       kernel operations, input records and expected values for solidcore's rig, in DIR/<area>/<case>.json; --validation: when SMLib's
       full check runs (diagnostics.validation), default each_feature)
  solidcraft-cli fuzz [--from N] [--count N] [--jobs J] [--timeout S] [--steps N] [--minimise] [--out DIR] [--report FILE]
  solidcraft-cli mcp [--headless] [--in design.sc|script.json] [--connect 127.0.0.1:PORT [--token T]] [--allow-path DIR]... [--allow-any-path] [--require-allow-path]
                     [--param-check off|warn|strict] [--render-gpu] [--compact] [--structured] [--all-tools]
                     [--http 127.0.0.1:PORT [--http-token-file FILE] [--http-info-file FILE]]
      (--http ADDR: serve MCP Streamable HTTP on a loopback address (127.0.0.1:PORT, 127.0.0.1:0, or [::1]:PORT;
       non-loopback addresses are refused) so multiple local clients share one warm session; requires Authorization:
       Bearer <token> supplied via --http-token-file / SOLIDCRAFT_MCP_TOKEN, or generated from OS entropy and
       written to --http-info-file FILE as {"url", "token", "pid"} (0600 on Unix; on Windows place it in a
       user-private directory); generated tokens are never printed to stderr)
      (--compact, SOLIDCRAFT_MCP_COMPACT=1 or the app's Preferences › AI (with --connect): compact tool output for
       agents: inspect_design summarises sketches and takes `sketches` by name and a `bodies` filter, and tool JSON
       is not pretty-printed; off by default)
      (--structured: every tool result also carries its reply as data, structuredContent {result, notes?}, for
       programs that call the tools, such as a Python client; chat clients leave it off; off by default)
      (tools/list gives the core tools: find_commands and call_command, which reach every command, with batch, measure,
       inspect_design, body_topology, skill_reference and pending; every other tool still answers by name. --all-tools or
       SOLIDCRAFT_MCP_ALL_TOOLS=1 lists them all)
  solidcraft-cli mcp setup [--dry-run] [--client opencode|claude-desktop|claude-code|cursor] [--live]
      (adds a `solidcraft` server, with this program's path, to each installed AI client; --live adds `solidcraft-live` for the running app; alias: mcp install)
  solidcraft-cli plugin check <folder|plugin.zip> [--json]    what Install and a call would refuse, with fixes
      (check: what Install and a call would refuse, without running the plugin: the manifest and its size, permissions
       (net is refused), limits, the component's WIT world and version; each problem with how to fix it; exits non-zero on an error;
       a folder is checked without its tests folder and hidden files; plugin.inspect and plugin.run need the folder named after
       the plugin's id, as Install names it)
  solidcraft-cli plugin test <folder|plugin.zip> [--json] [--out DIR] [--require-cases]  run the plugin's tests/*.json on the real host
      (test: installs the package in a scratch folder and runs its test cases, tests/*.json, on the real host and limits;
       an entry with no case runs once with its defaults when it can; --json prints pass or fail per case; --out DIR keeps
       each case's resulting design and log; exits non-zero when a case fails; --require-cases also fails an entry no case
       covers, instead of skipping it; see the plugin guide in the docs)
  solidcraft-cli plugin precompile <plugin>    compile an installed plugin into the disk cache
      (precompile: compiles an installed plugin with the optimizing compiler into the plugin compile cache and returns, so
       later command-line and headless runs load it from the cache; exits non-zero when the plugin is unknown or there is
       no cache folder)
  solidcraft-cli crashes [list [--json] | show <id> | replay <id> | dir | clear [<id>]]
  solidcraft-cli licences
  solidcraft-cli gpu [--policy auto|hardware|software|cpu]
      (the GPU adapters a headless render can open, best first, the one the policy picks and the tier it
       lands on: gpu, gpu-software, or the CPU rasterizer (auto with no adapter, or cpu); the policy defaults
       to SOLIDCRAFT_GPU, else auto; exits with an error when hardware or software finds no such adapter)
  solidcraft-cli icon --out icon.png [--size 256] | --out icon.ico
  --debug, with any command: what SolidCraft logs (why a body has no display plan, why a save left its
      model cache out), on stderr; RUST_LOG=error|warn|info|debug|trace sets one level for every crate
  --max-file-size SIZE, with any command: read STEP and import files and design files up to SIZE for this run
      (for example 2GB or 1500MB; at most 16GB; the defaults are 512 MB and 256 MB, and a smaller SIZE keeps them)
  --plugin-limits FILE.json, with local commands: user ceilings {max_fuel, max_memory_mib, max_host_calls, max_deadline_ms}; defaults 100000000000 / 128 MiB / 256 calls / 30000 ms, invocation defaults remain 10000000 / 64 MiB / 256 calls / 5000 ms of guest time. With mcp use --headless; connected desktops keep their own preferences.
  --plugins-dir DIR, with local commands: the folder plugin.install installs to and importers are found in;
      default: the desktop app's plugins folder.
  --keep-plugin-approvals, with local commands: keep plugin approvals between runs, in the plugins folder's grant
      store (DIR/.grants), shared with the desktop app, so a plugin installed and approved there or in an earlier run
      is used here; list them with plugin.grants and take one back with plugin.revoke. Without it, approvals last for
      the run.
```
