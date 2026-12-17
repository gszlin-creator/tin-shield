# Kesh mobile playtest

## Warren plan and standing tactics

The fresh 390 × 844 Chromium touch run used Balanced, automatic intake and a 24-second decision interval after the opening. It used the Kin Hall as projects became affordable. The test entered Poison Gardens at 12m 42s with 235 residents and nine defeats. It cleared the Orchard at 18m 42s with 569 residents and ten defeats. These are simulated checkpoints with the clock held during menu use. Run with `AUTO_JOBS=1 PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs` after building.

This baseline leaves the discretionary bonuses out. The Gate and the middle of the Chapel caused most of the setbacks. The last six floors added one defeat. Compare against a run buying standards and landmarks before increasing late-game rewards. The surplus at the final checkpoint included 9,335 gold, 1,830 Copper, 1,306 Oak and 5,141 Food.

Separate tests use late-game supplies at 320 and 1280 CSS pixels to cover Brace and Counter, contracts, specialisations, construction, the four Kin Hall decisions, standards, crafting, shrine display, farming and reload. Inspect the moving crowd separately with reduced motion off. Browser emulation cannot measure physical device touch latency or battery cost.

## Historical playtests before standing tactics

### Forecast, Intake and dungeon hazards

Two fresh 390 × 844 Chromium touch runs used the same 24-second decision interval and expanded staffing at 24 residents. They start without a shrine pair and do not take optional contracts. The timings below are game-clock checkpoints with time held still during menu decisions. The scripts visit some menus more often than necessary. Tap counts compare these scripts only.

| Checkpoint | Manual staffing | Automatic staffing |
| --- | ---: | ---: |
| First observed Gardens patrol | 10:42 | 13:30 |
| Campaign clear | 15:30 | 19:54 |
| Population | 595 | 562 |
| Defeats | 4 | 11 |
| Scripted taps | 521 | 265 |

The automatic route sets the Camp targets, switches to Warren and directs excess recruits to a marching role. It also avoids repeated formation and policy selections. The manual route adjusts fishers more often. The automated run reached the Chapel earlier with fewer fighters and suffered seven losses around the Abbess. Five fishers left over 6,000 food at the end. Reduce the fishing target when surplus grows, release extra fishers by hand and use Assign now. In the Chapel match Bilge fang and Sluice key to suppress the echoes.

Run `npm run build`, then `PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs` with and without `AUTO_JOBS=1`. The standard touch suite separately exercises the forecast, priority, reserve, seals and active contract reload with touch at 320 pixels and mouse at 1280. The combat tests compare future turns with real outcomes.

## Earlier baseline before the balance pass

Two clean saves on a 390 × 844 Chromium touch viewport cleared floor 20. The script advances game time, reads the save and uses on-screen buttons for every action. It neither seeds resources nor changes the save. It centres targets before tapping, so the separate touch suite covers actual swipes. After the opening, the script checks progress every 24 game seconds. These times are checkpoints, not estimates of a new player's session length.

Run `npm run build` and `PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs`. Set `EARLY_INDUSTRY=1` to expand gathering at 12 residents instead of 24. Both strategies use automatic welcomes, automatic travel between bosses, batch assignments, research, hearth improvements and captain orders when available. Neither needs to equip a relic or improve a workshop.

| Checkpoint | Early gathering | Warband first |
| --- | ---: | ---: |
| First bunkhouse purchase | 0:42 | 0:42 |
| First observed floor 4 clear | 3:54 | 2:18 |
| First observed Cellar King clear | 4:18 | 3:54 |
| First observed patrol in Poison Gardens | 9:30 | 9:30 |
| All 20 floors clear | 13:30 | 13:06 |
| Final population | 566 | 600 |
| Defeats | 5 | 4 |
| Scripted taps | 443 | 438 |

## What changed the outcome

**Workforce.** At 12 residents, four miners, four woodcutters, two fishers and a smith left only the Chief fighting. The early build lost five times before reaching the Cellar King. Waiting until 24 residents to expand mining and woodcutting moved the difficulty to the boss. Show projected marching strength while assigning workers. Let the player keep a reserve and assign new arrivals in one action. The script repeatedly checks menus and reselects formations, so its tap count is an upper-workload example.

**Orders.** Two additional fresh openings reached the Cellar King with 70 HP, 33 damage per turn and the same 12 residents. Charging whenever ready lost on turn six. Blocking each Royal crush cut 21 damage to 5, leaving 13 HP before the winning tenth blow. The warning is useful, but a player who spends a boost on turn one cannot block turn three. Show the next three enemy turns alongside the shared cooldown. Keep this timing puzzle.

**Late campaign.** No deaths after the first boss in either complete run. The second had 581 marching at the last boss, 5,903 damage against 17,962 HP, 1,680 food and about 13,800 gold. The Den filled all 600 beds before the finale. There is little pressure to specialise or experiment with the shrine. Try optional Garden challenges that reward using existing systems before raising mandatory costs.

## Original recommendations before this pass

1. Give the Chief a three-turn forecast and show the marching count after a proposed job change. Offer saved staffing priorities after rescuing Fen.
2. Add optional Garden contracts. Try a pollen surge countered by stockpiled Tonic or a timely Block. Spend excess gold on visible room commissions with a story and a distinct silhouette.
3. Let the docks on Rue’s chart become the first foreign expedition. Send a detachment while the home Den keeps producing. Start with one port, a local supply problem and a return cargo that changes the Kesh docks.
