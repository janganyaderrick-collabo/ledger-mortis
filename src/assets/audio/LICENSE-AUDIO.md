# Sound effects: source and licence

The two files in this folder are not covered by the MIT license of the repository.

| File              | Source        | Author on Pixabay   | Pixabay id |
| ----------------- | ------------- | ------------------- | ---------- |
| `gate-laugh.mp3`  | "Scary Laugh" | oliper18            | 377526     |
| `realm-laugh.mp3` | "Evil Laugh"  | freesound_community | 89423      |

Both are used under the Pixabay Content License, which allows free use and modification inside
other works without attribution, and does not allow selling or redistributing the files on their
own. Credit is given here anyway.

Changes made: silence trimmed at both ends, converted to mono 44.1 kHz, loudness-normalised to
-16 LUFS and re-encoded at 96 kbit/s with ffmpeg. In the app, every voice is also slowed and
lowered (4 to 12 semitones), layered, echoed and reverberated at runtime (`src/ui/audio`).
