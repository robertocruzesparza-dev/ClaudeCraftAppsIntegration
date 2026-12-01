# Evals: filmcraft

## Scenarios

1. **Assemble and export.** Input: "put intro.mp4 and clip.mp4 together with music, export MP4". Expected: newSequence, media_import, project_inspect for ids, timeline.place, audio on A1, exportMedia with wait:true, checks offlineMedia, probes the result.
2. **Async export.** Input: file.exportMedia without wait. Expected: knows it returns a job; passes wait:true or polls jobs.list before ending.
3. **Probe.** Input: "what codec and length is this video?". Expected: craft_cli filmcraft probe, no session.

## Should trigger

1. Edit these clips into a 30-second video.
2. Add captions to my video.
3. Color grade this footage warmer.
4. Export my sequence as H.264.
5. Put music under this clip.
6. Trim the first 5 seconds.
7. What resolution is this MP4?
8. Add a title over the first clip.

## Should not trigger

1. Design an animated logo reveal. (effectcraft)
2. Make a GIF animation from drawings. (anicraft)
3. Mix a podcast. (soundcraft)
4. Download a YouTube video.
5. Write a video script.
6. Make a thumbnail image. (photocraft)
7. Explain video codecs.
8. Build a video player in HTML.
