# Evals: lightcraft

## Scenarios

1. **Brighten.** Input: "this photo is too dark". Expected: renders before, set_develop light.exposure and shadows, renders after, compares, exports.
2. **Batch look.** Input: "apply the same look to all 40 photos". Expected: develops one, develop.copy and develop.paste (or apply_preset with ids), spot-checks renders.
3. **Library persistence.** Input: "keep my library for next time". Expected: explains the headless library is temporary and the config's --library option.

## Should trigger

1. Develop these raw files.
2. Fix the white balance in this photo.
3. Make these photos look warmer and more vibrant.
4. Apply one preset to the whole shoot.
5. Merge these brackets into an HDR.
6. Stitch these into a panorama.
7. Export these at 2048 px long edge.
8. Brighten the sky in this photo with a mask.

## Should not trigger

1. Remove a person from this photo. (photocraft)
2. Add text to this photo. (photocraft)
3. Make a collage. (photocraft)
4. Organize my photo folders by date.
5. Explain aperture and ISO.
6. Edit this video's color. (filmcraft)
7. Make a logo. (vectorcraft)
8. Resize images with Python.
