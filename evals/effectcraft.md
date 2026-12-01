# Evals: effectcraft

## Scenarios

1. **Title render.** Input: "a 3-second fade-in title as MP4". Expected: comp.new, layer.newText, add_keyframe on transform/opacity and transform/scale, render_preview at several times, save_project with an absolute path, craft_cli render to h264, probe to verify.
2. **Relative path.** Input: save_project with "title.ecproj". Expected: knows it is refused and uses the absolute primary-folder path.
3. **JSX request.** Input: "run this After Effects script". Expected: explains run_script is refused while confined; offers commands or the CLI script subcommand when the user asks.

## Should trigger

1. Make an animated title for my YouTube intro.
2. Create a lower third with my name.
3. Animate my logo with a glow reveal.
4. Render this composition to ProRes.
5. Add a wiggle expression to this layer.
6. Make kinetic typography for a quote.
7. Create an animated gradient background loop.
8. Track this footage and attach text.

## Should not trigger

1. Cut my vacation clips together. (filmcraft)
2. Make a hand-drawn character animation. (anicraft)
3. Animate a website hero in CSS.
4. Make a GIF of a bouncing ball. (anicraft)
5. Color grade this footage. (filmcraft)
6. Add music under my video. (filmcraft)
7. Write an After Effects tutorial.
8. Edit a photo. (photocraft)
