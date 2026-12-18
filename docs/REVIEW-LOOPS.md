# Goblins! · review log

The [review loop protocol](../AGENTS.md#review-loop) reserves twenty iterations for improving existing behaviour. New work belongs in the proposal list. Keep an evidence trail even when the best decision is to keep something unchanged.

## Review 1 · finding an activity and coming back

Scope covered the existing navigation, the painted chart and towns, explanations and Settings after expansion loop five. The starting problems were unexpected page changes, ambiguous targets, clipped controls and unexplained political colours. The following are focused review iterations with shared regression runs on grouped builds. They are not separate runs through the campaign.

| # | Question or finding | Decision and evidence |
|---|---|---|
| 1 | Can someone who knows the verb find the page? | Use task descriptions in matching. “Recruit” reaches Warband and “send a boat” finds Voyages. |
| 2 | Can Find escape the current section? | Search across sections. Test recruitment from the Den filter and return to Settings. |
| 3 | Can search bypass progression? | Keep the floor 8 requirement on voyages. Verify it clears after the Old Gate. |
| 4 | Can a shortcut interrupt a deployed party? | Keep Resume battle available and restrict changing floors. Exercise both in an active raid. |
| 5 | Does a visit forget where the player was? | Preserve the selected landmark. Visiting Heroes from Kesh and going back selects the Inn again. |
| 6 | Escape at the root could open Inspect. | Narrow the return selector. Press 1 then Escape and check no dialog is open. |
| 7 | Checking a header number used to move the player. | Inspect each resource in place. Closing it preserves the activity heading. |
| 8 | Does reading the breakdown change the simulation? | Compare a deployed save before and after all four views. Check for missing or invalid numbers. |
| 9 | Is the population readout understandable at the start? | Check singular wording and separate people from weighted marching slots. Compare fresh and populated headers. |
| 10 | Do the chart labels collide during regional navigation? | Check bounding boxes at rest in All, Peaks, Plains and Coast. Keep 8, 4, 3 and 3 visible destinations. |
| 11 | Does a trade route imply ownership? | Check the same Highrook marker as a partner and a governed city. The ruler changes only after conquest. |
| 12 | Does the city agree with the chart? | Check eight headings on a mixed political save. Preserve the local culture in the governed city description. |
| 13 | Is a sealed town accidentally interactive? | Verify Highrook has no actionable landmarks before Gormund’s fate and opens afterwards. |
| 14 | The Kesh Inn extended beyond a 320px viewport despite a locked page width. | Constrain the illustration width independently of its minimum height. Check both edges of all 22 buttons. |
| 15 | Does fitting the painting shrink the controls? | Require at least 44 by 44 CSS pixels per landmark with no pairwise overlap on narrow and wide layouts. |
| 16 | Could Pip point at the wrong place when beds fill up? | Direct the housing lesson to the actual building control. Verify its exact target on a full warren. |
| 17 | What if the first recipe is absent? | Point the hunt explanation at its source. Check the selected element on a populated save. |
| 18 | Do lesson replays leave a stale highlight behind? | Replay all 14 unlocked lessons, check the indicated control and visible guide and return after each. |
| 19 | Does hiding tips survive a refresh? | Turn tips off, reload and check that the patrol note stays hidden. Re-enable tips before reset. |
| 20 | Can a player back out of reset? | Dismiss confirmation and check the note remains. Accept in an isolated browser save and verify the first lesson is available again. |

### Reproduce

Run npm test, then npm run playtest with PLAYTEST_CHROME pointing to Chromium. Run node scripts/review-navigation.mjs against the resulting dist for the late-save landmark and guide checks. SHOTS optionally collects screenshots. The tests combine fresh saves, seeded saves, actual browser taps and programmatic activation for exhaustive target checks. Phone results are browser emulation. They cannot establish physical device performance or whether a first-time player understands the wording.
