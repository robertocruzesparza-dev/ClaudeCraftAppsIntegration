# CraftKit skill evals

Each file lists three eval scenarios with expected behavior and a trigger set: 8 prompts that should activate the skill and 8 near-misses that should not (the skill they belong to is in parentheses).

## Status

| Check | Result |
| --- | --- |
| Live runs | One recipe per app in `test/e2e/recipes.json` runs through the gateway against the real apps and checks the image and file it produces: 19 of 19 pass (Windows 11, app versions in CHANGELOG.md). Several scenarios here come from mistakes those runs caught (absolute paths in EffectCraft, relative paths in MaterialCraft and TextureCraft, FilmCraft's async export, AniCraft's step format). |
| Scenarios | Written from the tested recipes and gotchas; not yet graded with a fresh agent per skill. |
| Trigger sets | Written; not yet routed blind by a fresh agent. Run them before changing a description. |

How to run the trigger check: give a fresh agent only the names and descriptions of the 21 CraftKit skills plus the neighbors you care about (for example `ui-ux-pro-max`, `hyperframes`, `frontend-design`), ask it to pick a skill or none for each prompt, and record misses here.

| Skill | File |
| --- | --- |
| craftkit | [craftkit.md](craftkit.md) |
| craft-pipelines | [craft-pipelines.md](craft-pipelines.md) |
| anicraft | [anicraft.md](anicraft.md) |
| cadcraft | [cadcraft.md](cadcraft.md) |
| craft-anything | [craft-anything.md](craft-anything.md) |
| deckcraft | [deckcraft.md](deckcraft.md) |
| designcraft | [designcraft.md](designcraft.md) |
| effectcraft | [effectcraft.md](effectcraft.md) |
| figcraft | [figcraft.md](figcraft.md) |
| filmcraft | [filmcraft.md](filmcraft.md) |
| gridcraft | [gridcraft.md](gridcraft.md) |
| lightcraft | [lightcraft.md](lightcraft.md) |
| mailcraft | [mailcraft.md](mailcraft.md) |
| materialcraft | [materialcraft.md](materialcraft.md) |
| pdfcraft | [pdfcraft.md](pdfcraft.md) |
| photocraft | [photocraft.md](photocraft.md) |
| solidcraft | [solidcraft.md](solidcraft.md) |
| soundcraft | [soundcraft.md](soundcraft.md) |
| texturecraft | [texturecraft.md](texturecraft.md) |
| vectorcraft | [vectorcraft.md](vectorcraft.md) |
| wordcraft | [wordcraft.md](wordcraft.md) |
