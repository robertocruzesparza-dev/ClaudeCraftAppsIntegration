---
description: Open a Craft app's window and let Claude work in it live, so you can watch and take over.
argument-hint: "<app> (e.g. deckcraft, vectorcraft, photocraft)"
---

Switch the Craft app "$ARGUMENTS" to live mode:

1. If it has unsaved headless work this session, save it first (switching drops the headless document).
2. Call `craft_live {app: "$ARGUMENTS", action: "open"}`.
3. The window opens on its start screen. If there is work in progress, open the saved file in the window (the app's open tool); otherwise ask the user what to make.
4. Tell the user the window is theirs too: they can watch, click and type, and `craft_live {action: "close"}` returns to headless.

If the app has no live mode (PdfCraft, Craft Anything), say so and keep working headless.
