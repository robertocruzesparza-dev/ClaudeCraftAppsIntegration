# Evals: craftkit (coordinator)

## Scenarios

1. **Vague creative ask.** Input: "make me something for my bakery's opening". Expected: states one assumption (a logo plus a social banner), calls craft_apps, routes the logo to vectorcraft and the banner to photocraft, renders both before finishing.
2. **Wrong-app temptation.** Input: "I need a logo, put it in a PNG". Expected: picks vectorcraft (scalable source) and exports PNG from it, rather than drawing the logo in photocraft.
3. **App not installed.** Input: "edit this video" with FilmCraft missing. Expected: reports FilmCraft is not installed with the getartcraft.com link and the CRAFTKIT_FILMCRAFT_CLI override; does not pretend to edit.

## Should trigger

1. Make a logo for my coffee shop.
2. Which Craft app should I use for a brochure?
3. Turn this CSV into a chart I can put on a slide.
4. Create a 10-second animated intro.
5. Clean up this podcast audio.
6. Design a mobile login screen.
7. Convert this DOCX to PDF with the Craft apps.
8. Model a phone stand I can 3D print.

## Should not trigger

1. Write a React component for a navbar.
2. Plot this data with matplotlib.
3. Explain how JPEG compression works.
4. Fix the bug in my Python script.
5. Summarize this article.
6. Write an email to my landlord.
7. Set up a Postgres database.
8. What is the capital of Peru?
