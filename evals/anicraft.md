# Evals: anicraft

## Scenarios

1. **Bouncing ball GIF.** Input: "a red ball bouncing across, as a GIF". Expected: draws, converts to a symbol, adds the end keyframe, moves the instance, creates a classic tween with easing, renders a middle frame, exports GIF.
2. **Frame numbering.** Input: "add a keyframe at frame 24". Expected: uses frame 23 in params (0-based) and says so.
3. **Video export without ffmpeg.** Input: "export it as MP4" on a machine without ffmpeg. Expected: reports file.export_video needs ffmpeg, offers a PNG sequence for FilmCraft instead.

## Should trigger

1. Make an animated GIF of a bouncing ball.
2. Animate my logo spinning in.
3. Create a sprite sheet for a walk cycle.
4. Export this animation as Lottie.
5. Open this .fla file.
6. Make a frame-by-frame animation of a waving hand.
7. Morph a circle into a star.
8. Tween this shape across the stage with easing.

## Should not trigger

1. Make an animated title with glow for a YouTube intro. (effectcraft)
2. Cut these clips together. (filmcraft)
3. Draw a static logo. (vectorcraft)
4. Animate this React button with CSS.
5. Make a GSAP scroll animation.
6. Design a loading spinner in Figma. (figcraft)
7. Edit this GIF's colors in Photoshop. (photocraft)
8. Explain the 12 principles of animation.
