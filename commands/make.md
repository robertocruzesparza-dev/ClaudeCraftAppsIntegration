---
description: Make something with the Craft apps (a logo, deck, document, video, 3D part…). Claude picks the apps, builds it, checks it visually and saves the files.
argument-hint: "<what to make>"
---

The user wants: $ARGUMENTS

1. Load the `craftkit` skill. If the request spans several apps, also load `craft-pipelines`.
2. Call `craft_apps` to learn what is installed and where files go.
3. Choose the app or apps. Load each app's skill before using it.
4. If anything essential is missing (size, format, text, brand colors, audience), make a sensible choice, state it in one line, and continue. Ask only when a wrong guess would waste the work.
5. Build it with `craft_tools` and `craft_call`, rendering and looking after each major step.
6. Save native source files and the requested exports in the primary folder, and verify each output (`craft_view`, `info`, `probe`).
7. Finish with what you made, the file paths, and anything you could not check.
