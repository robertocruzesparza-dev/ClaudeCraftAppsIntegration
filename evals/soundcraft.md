# Evals: soundcraft

## Scenarios

1. **Voice cleanup.** Input: "clean up voice.wav for a podcast". Expected: imports, inserts eq_7band and compressor, fades, bounces, reports LUFS and true peak against about -16 LUFS and -1 dBTP.
2. **Master too loud.** Input: bounce reads -9 LUFS. Expected: lowers the maximizer target and bounces again.
3. **Convert.** Input: "convert this to 44.1 kHz 16-bit". Expected: craft_cli soundcraft convert, no session.

## Should trigger

1. Clean up this podcast recording.
2. Mix these four stems.
3. Master this song to -14 LUFS.
4. Add a fade in and out to this audio.
5. Make a simple drum loop.
6. Normalize this WAV.
7. Add reverb to the vocal track.
8. Bounce the mix to FLAC.

## Should not trigger

1. Put this music under my video. (filmcraft)
2. Transcribe this audio.
3. Compose a song with lyrics.
4. Generate a voice with text-to-speech. (filmcraft tts)
5. Explain compression ratios.
6. Download this song.
7. Edit a video's audio levels. (filmcraft)
8. Build an audio player in JavaScript.
