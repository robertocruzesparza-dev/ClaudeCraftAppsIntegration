# Evals: photocraft

## Scenarios

1. **Social banner.** Input: "a 1200x630 banner with my headline". Expected: doc_new, gradient fill layer, type.create at a baseline, render_preview, saves PSD and exports PNG.
2. **Flatten warning.** Input: doc_export to PNG. Expected: notes the flatten warning and saves a PSD too.
3. **Logo request.** Input: "make a logo in Photoshop style". Expected: suggests vectorcraft for a scalable logo, uses photocraft only for raster mockups.

## Should trigger

1. Make a YouTube thumbnail.
2. Create a social media banner with my headline.
3. Remove the background from this product photo.
4. Composite these two photos.
5. Add a drop shadow to this text layer.
6. Retouch this portrait.
7. Batch resize and watermark these images.
8. Open this PSD and change the headline.

## Should not trigger

1. Design a scalable logo. (vectorcraft)
2. Develop these raw files. (lightcraft)
3. Make an app mockup with components. (figcraft)
4. Generate an image with AI.
5. Explain layer blend modes.
6. Edit this video. (filmcraft)
7. Make a print brochure. (designcraft)
8. Resize images with ImageMagick.
