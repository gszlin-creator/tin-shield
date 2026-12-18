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

## Review 2 · combat, terrain and balance

The baseline was aa875ad. The primary route started with one Chief, no seeded equipment and an empty save in touch-enabled Chromium at 390 × 844. The script advanced the clock in batches, made decisions through the interface and read the save for assertions. It used automatic welcome, staffing, a drill, crafting, captain standards and river voyages. The tribe patrolled through floor 20 before doing the field campaign. A second fresh tribe took the Kesh raids at the first opportunity. Both used Balanced. Timing is simulated elapsed time at observation, with no reading time charged for orders. These are reproducible routes, not estimates of human play time.

| Milestone | Game clock | Evidence |
|---|---:|---|
| Old Gate | 5m 30s | 54 residents. First patrol defeat recorded on this approach. |
| Poison Gardens entry | 10m 42s | 14 floors clear, 218 residents. Third captain standard purchased. |
| Floor 20 | 16m 42s | 514 residents, two patrol defeats, three crafts displayed. |
| Outer Light return | 20m 48s | 600 residents, Moon harbour, Crown of Kesh. Seven boat departures including batches. |
| Ivara and the last pact | 22m 08s | All 24 stories, Khazdrum taken by force, five trade pacts and both tribal alliances. All 18 school projects. |
| Beacon lit and reloaded | 35m 08s | All three boss seals, three trips to each of the six river stops, 677 taps for the entire route. |

### Twenty iterations

These checks share builds and regression runs. A retained decision means that its test supported the existing behaviour.

1. **Patrol or raid.** Kept the automatic route. Fresh saves cleared the full dungeon by patrol and by substituting field orders at all three boss gates. Early raids finished floor 20 at 17m 06s with one patrol defeat.
2. **Early gate.** The first available draft had three Shields, short of the one-order threshold. Two Hold orders secured the sluice. The fight lasted four rounds with 98 resolve. Kept the partial bonus.
3. **Patrol timing.** Relabelled the ordinary exchange and named the next heavy hit on the automatic order. Checked the live forecast on the Gardens route. Standing orders still worked away from Adventure.
4. **Steel stall.** The original Warren preset put one smith opposite one runesmith. The first run stayed at eight Steel even with thousands of Copper. Warren now targets two smiths. Camp and saved targets stay intact.
5. **Material protection.** Pinning construction got an otherwise stuck run to Moon harbour. Clarified what tracking protects and what to do when protection is off. Verified a protected build during the final route.
6. **Last sailing.** The tracked-only run stalled again at eight Steel, below the 42 needed. Replaced the generic disabled cargo label with the shortfall. The new staffing route sailed with no Twin bellows research.
7. **Local selection.** Two short local lines could abandon most of the twelve slots. Preserve one local option and fill the other from available depth. The regression case fills 12 slots automatically and still permits an explicit five-slot party.
8. **Swaps.** Show changed task times and raid slot use on replacements. Verify selection, reversal, local reset and previous-party recall with the browser suite.
9. **Command sequence.** Move the lead choice above departure and expose it before siege confirmation. Keep the two different troop positions and their bonus labels. Check the ford and Khazdrum.
10. **Status leakage.** A paused patrol’s Burn marker appeared over a fresh raid opponent. Isolate patrol badges. Check the opening field bars against the saved raid state.
11. **Prediction.** Replace “Keep” with remaining resolve and distinguish an unfinished objective from an ordinary blocked hit. Check each order chosen in 336 pair trials against the resolved value.
12. **Healing.** Shaman recovery could disappear from the accounting. Show the actual rounded recovery in combat inspection and the log. Two Shamans restored three in the regression case.
13. **Rogue.** Repeated flanks after using the one-shot trick bypassed the warband repetition cost. Count them as flanks again. Check the six-point difference against a charge.
14. **Carapace.** The opening shield erased the terrain cost too. Apply it to the attack first. Ignoring the sluice now costs nine and securing it costs zero in the test case.
15. **Regional difficulty.** The fully prepared baseline finished 20 of 25 fights at full resolve. Lengthened later encounters and adjusted attack pressure outside the opening regions. The final fresh route had 14 full finishes, including all six opening fights. The two routes differed in staffing and equipment timing.
16. **Ivara.** The first regional tuning knocked out all 15 unupgraded pairs without a fast route at the last site. Retimed the enemy pattern and softened channel attrition. Two of those pairs still lost. Keep the advantage for Shamans and Lords.
17. **Party crossover.** At equal cost, Shields and Raiders beat Bugbears and Archers by 31 resolve in Kesh. Bugbears and Archers led by 15 in Highrook and 47 in Saltwick. Kept the reversal. See the [pair comparison](COMBAT-REVIEW.md#combat-and-balance-review--second-pass).
18. **Reserves.** Clarify that a rally buys time without advancing either siege task. Verify both tasks on a narrow phone and persistence through reload. A fixed early-reserve policy won 31 of 48 sieges against 36 for matching intent.
19. **Short phones.** The dock hid parts of the forecasts at 320 × 568. Condensed the field header and kept the task numbers together. In the retest the reserve button ended at 470px and the dock began at 490px. Guard both the king and siege layouts with browser assertions.
20. **Late rewards.** Verified both traditions in all three schools, three seals, beacon activation and reload. Also replayed all four rotating Kesh contracts from the completed story save. They paid and the rotation persisted. Kept these rewards unchanged.

### Reproduce and interpret

After building, set PLAYTEST_CHROME to a Chromium executable and run `node scripts/review-combat.mjs`. Set EARLY_RAIDS=1 for the alternate Kesh gate route. SHOTS optionally saves screenshots and a late browser checkpoint. Run the audits in the combat review separately. Local picks remains generous and the roster test favoured Shields. Even the revised build allowed a prepared, preview-led sweep. Further tuning should use human mistakes and time spent choosing, especially where the shipyard competes with the army for workers. The main route covers the campaign endpoints and one mixed political history. Alternate verdicts and political paths are covered by seeded tests.
