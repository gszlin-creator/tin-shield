# Goblins! · Codex art direction

[The original full-body Chief](art/codex-chief.png) is the gold standard for Codex character art. Use this image directly when drawing new poses, costumes and characters. It takes precedence over the later compact studies and experimental animation sheets.

![The Chief grinning with his chin up, hands on hips and a red plume sweeping left](art/codex-chief.png)

## What to preserve

- **Ink.** Follow the uneven dark brown strokes around the ear, grin, elbows and boots. Let the pen taper and catch on the paper. Keep the silhouette clear at phone size.
- **Watercolour.** Match the variation within the red cape and the blue tabard. Let light washes show through, with pigment gathering in folds. Leave quieter areas between brush marks. Avoid a uniform fill or exaggerated blooms.
- **Colour.** Take the yellow-green skin, warm pink ear, scarlet plume, muted indigo tunic, blue and gold crescent and weathered leather directly from the painting.
- **Character.** The Chief lifts his chin and plants his feet as if his plan has already worked. Preserve that confidence in his movement. Give other goblins their own expressive gestures.

## What can change

Proportions are flexible. The long limbs in this illustration work well for the Chief. Let a character’s job and action guide the silhouette. Give hands, costume, tools and boots the same pen and wash treatment as the face.

Check the complete pose beside this painting at full size and at gameplay scale before separating it into animation parts. Compare the assembled rig against the same reference again in motion.

## Folio I · The Chief in motion

[Open the interactive study](https://gszlin-creator.github.io/tin-shield/codex/) or [watch all five loops](https://gszlin-creator.github.io/tin-shield/codex/study.mp4). This folio runs separately from the campaign and never accesses a save.

Use **Original** to compare with the untouched painting. Tap it again to return. Pick Idle, Walk, Mine, Carry or Hoist to repeat one action. Pause and Step advance the review one pose at a time. Auto cycles through the five actions. Reduced motion starts paused.

The source in `public/codex/chief.png` must match the approved plate byte for byte. The rig clips the painting once at load time. Small samples of the painted folds fill the hidden areas under the hands and sleeves. The joints follow the feet and tool grips. Check the grin at the top of the swing, the breeches on impact and the trailing plume at both ends of the walk. New angles will need their own drawings, particularly the hands and the turn.

Keep the stepped cadence of 16 poses per second. The footer measures browser frame callbacks and average JavaScript drawing time per callback, including skipped repaints. It excludes final GPU composition. The 7 and 25 settings repeat the same rig at different phases to test crowd readability and cost. Check these settings on hardware before picking a crowd limit.
