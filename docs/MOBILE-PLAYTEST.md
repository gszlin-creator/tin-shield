# Kesh mobile playtest

## Brackenreach

An accelerated fresh 390 × 844 touch run on the second checkpoint reached Poison Gardens at 11m06s with 188 residents. It cleared floor 20 at 17m06s with 488 residents. The Outer Light was visited by 21m36s with 600 residents. The script used Reeds, automatic jobs, the command tent, the four heroes, investment in the Den, crafting and all six river stops. It finished with three crafted relics, no defeats, 642 taps, 117 shipyard taps and no browser errors. The previous comparable route took 23m45s and lost once. These are single scripted runs. Different decisions and timing prevent attributing that difference to the build.

The city branches use separate stocked saves at 320, 390 and 1280 widths. The tests walk the three plains conflicts and Gormund’s three encounters through real buttons, reload at the final phase and verify Highrook. The smallest phone chooses invasion, spends a reserve and restores the school. The other widths sign a trade pact and cross-train. Only the 390 run chooses execution. These saves do not claim the new cities were played end to end manually. See [the campaign sweep](../src/horde/expeditions.test.ts) for all cities, all six school unlocks, save round trips and negative tests.

## Navigation, discoveries and combat effects

A fresh save using the new controls in 390 × 844 touch Chromium cleared floor 20 at 20m15s and reached the Outer Light at 23m45s on an accelerated game clock. The run used 660 taps, finished with 600 residents, one defeat and visits to all six ports. No browser errors were logged. The campaign ran before the final map and Council illustration adjustments. Treat this as a check that the route works. A scripted player spends resources much faster than someone reading the story.

A visual check caught the global icon height shrinking Tribe’s reach into a strip. The Desk test now measures the map at all three scales and checks return navigation. The existing touch test also covers Pip’s opening note and both answers to the reset prompt.

## Chief’s Desk and Kesh trade

Two fresh 390 × 844 Chromium touch runs used the normal controls with an accelerated clock. Neither measures real play time or physical phone performance.

| Reeds pilot | Floor 20 | Outer Light | Defeats | Final gold |
| --- | ---: | ---: | ---: | ---: |
| Manual river route | 17m 06s | 21m 36s | 0 | 25,276 |
| Customs and trade | 20m 15s | 23m 45s | 1 | 28,548 |

The second pilot signed three customs, bought two furnishings, ran a Work song, repeated the Laundry steps, stopped the order while at sea and delivered to the laundress and salt cutters. It reached the Outer Light with 600 residents. The boat quoted 3,845 gold before those two deliveries. The pilot deferred shipyard checks until it held enough material. River interactions fell from 117 to 57 by that script’s count, but overall taps rose from 623 to 640 including civic actions. Different decisions and seeds prevent attributing this difference to the interface alone. Late gold accumulation remains high.

The fixed-drill comparison in `routes.test.ts` holds the starting seeds, Balanced policy and studies 0–5 constant across four files, 20 seeds and three sailing modes. Every file reached all six ports in 60 of 60 runs. Median defeats were 4 for Reeds, 0 for Lanterns, 1 for Long Paws and 0 for Court. Long Paws previously stalled at Mother of Rue in all 60 attempts. These pilots use the preferred file once available and can still farm, recruit and upgrade.

The Desk touch check starts with an advanced save to exercise all controls. It verifies scroll position over a tick, confirmation before signing, persistence on reload, fitting construction and stopping a repeat without cancelling its current cargo. Widths are 320, 390 and 1280 pixels.

## River and drill release

Three checks answer different questions.

- **Can a fresh tribe reach the Gardens using mixed intake?** At 390 × 844 in Chromium touch emulation, an accelerated pilot chose Reeds when the Drill yard opened. It cleared floor 20 after 1,002 simulated seconds, two losses, 489 residents and 435 taps. It earned all captain standards, displayed all three crafted pieces and resolved three shared stories. This pilot stayed on the dungeon route. Add `REEDS=1 SCOUT=1 ROTATE=1` to the council command below.
- **Can a growing tribe trade and complete the campaign?** `src/horde/routes.test.ts` runs 50 fresh simulations with five initial preferences, decisions every four to eight beats, both Guard and Balanced starts, varying cargo and letter decisions. The first sweep reached the last port in only 11 of 50. Full rosters stranded the crew. Repeated challenges also interrupted recovery. The revised pilot releases volunteers after the campaign, waits for patients after two losses, can switch to Reeds and buys standards after three, uses Balanced after five and trains on a previous floor when below 135% of the suggested slots after a loss. All 50 reached the Crown and visited six stops. The median time to clear Kesh was 19m 10s, ranging from 17m 16s to 25m 36s. Median losses were six. These figures measure reachability with a responsive pilot. They do not estimate typical play time or isolate the effect of one mechanic.
- **Can a player use the new controls at small and large sizes?** `scripts/playtest-quay.mjs` starts with a mature settlement and visits all six stops at 320 and 1280 px. It checks reloads, receipts, stage changes, tracking, letter confirmation, saving and recalling fighters, mixed Intake and crew release. With no fishers the test settlement exhausted its pantry. The dispatch screen now shows the missing supplies before proposing a transfer. The full sailing test staffs five fishers. Additional spot checks covered the lamp and letters at 390, 860 and 1280 px. All browser measurements use emulation.

## Warband slots and hero reports

A fresh 390 × 844 Chromium touch run cleared all 20 floors in 17m 30s of accelerated game time with 540 residents, three defeats, 459 taps, all three captain standards, three displayed crafts and three shared stories. The first version of weighted recruitment stalled at the Candle Choir. Helpers now count toward endurance and post-fight recovery. Large attackers gained power and enemy health ramps more slowly past the Cellars.

Two additional runs changed automatic intake after the Drill yard. Always choosing archers stalled at the Candle Choir with 88 residents. Choosing shields whenever they made up less than one third of the marching fighters and archers otherwise cleared all 20 floors in 16m 42s with 506 residents, 496 taps and no defeats. The pilot did not adjust its tactics after repeated losses. The result illustrates why the slot target alone cannot predict a fight.

The earlier rotating council run below took 15m 30s with no defeats. Both the pilot and the balance changed. The new pilot reads a second opinion when available, waits for the visible slot recommendation on manual boss entries and delegates the Wicker porter. A single route checks reachability, not average human completion time.

## Earlier Fireside Council runs

These are fresh saves using the same 390 × 844 Chromium touch setup, fixed starting time and accelerated game clock. The pilot checks progress at 24-second intervals after the opening. It buys all three standards and equips the three crafted relics. No manual Brace or Counter. Time includes recovery.

| Route | All 20 floors | Defeats | Population | Shared stories |
| --- | ---: | ---: | ---: | ---: |
| Before the council, corrected reserves | 17m 54s | 7 | 490 | — |
| Fen on patrol, Pip at the hearth, immediate challenges | 18m 18s | 10 | 491 | 1 |
| Same posts, consult scout | 15m 30s | 0 | 477 | 1 |
| Rotate Brindle and Saff in, consult scout | 15m 30s | 0 | 467 | 3 |

The first hero run repeatedly challenged the Abbess too early. Consulting the forecast delayed the first pair at the Old Gate and the Abbess. Rotation needed two more waits at the Abbess, then caught up. The rotating route gave all four heroes a title and finished at maximum personal rank with Saff on Patrol and Brindle at the Hearth. The fixed-pair run chose a guard bonus. Rotation took the supply choices. Personal gifts were checked separately with a mature save.

Two perfect clears under identical starting conditions leave an open tuning question. A player who always follows the suggested response may avoid much of the risk. Try varied seeds, interrupted sessions and blind human play before changing boss health or damage. These are reproducible examples. Player win rates remain unknown.

Run `HEROES=1 COMMAND_TENT=1 HOLD_GUARD=1 AUTO_JOBS=1 INVEST=1 PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs` after a build. Add `SCOUT=1` to consult the new hero reports and `ROTATE=1` to change posts as later heroes join. The regular playtest includes a separate mature-save tour at 320 and 1024 pixels in `scripts/playtest-fireside.mjs`.

## Stores and the Copper Kettle

Two fresh 390 × 844 Chromium touch runs used the same accelerated clock and default unlimited workshops. Reproduce with `COMMAND_TENT=1 HOLD_GUARD=1 AUTO_JOBS=1 INVEST=1 PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs`.

| Run | Mother of Rue cleared | Defeats | Population | Taps |
| --- | ---: | ---: | ---: | ---: |
| Stores with the old bunk reserve | 19m 54s | 7 | 490 | 500 |
| Release the reserve at 600 beds | 17m 54s | 7 | 490 | 445 |

Both reached 600 beds at the 11m 30s sample. The old Foundry had two Steel left, while the corrected one held 17. Keeping a budget for an impossible ninth expansion had delayed the Foundry and research. This is a single scripted route with a fixed start time. The result measures the reserve change. It cannot tell us whether a new player will find the controls faster.

Separate checks covered returning to a tracked build and room upgrades at 320, 390 and 1200 pixels, plus a discovery and a saved stock order at 320 and 1280. At 320 pixels a full gathering showed visible variation across 18 samples and a still illustration with reduced motion. These checks use browser emulation.

## Captain, specialisation and relic comparison

Each route began alone on the Wet Stairs with a fresh browser context. The same 390 × 844 Chromium touch harness used Balanced, Auto jobs and the same start time for the loot seed. Time advanced every 24 simulated seconds after opening while menu decisions took no simulated time. Each timestamp is the first observed checkpoint. These runs compare routes on one seed. They do not isolate each perk or measure human play time.

| Route | Old Gate cleared | Entered Gardens | Cleared Mother of Rue | Defeats | Population | Gold |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Prior baseline | 5m 30s | 12m 42s | 18m 42s | 10 | 569 | 9,335 |
| Mixed specialisations | 5m 06s | 13m 30s | 18m 42s | 10 | 600 | 9,625 |
| Sentinels and regrouping | 5m 06s | 11m 54s | 20m 18s | 7 | 516 | 9,624 |

Both investment routes bought all three standards, forged and displayed a rank-one Kettle claw, Carapace and Witchlight, and started with Seekers for a Tide shell. Neither commissioned landmarks or used manual responses. The mixed route selected Sentinels after obtaining the first material, Seekers again for a bell, Merchants in the Chapel once it dropped, and Sentinels for the Gardens. It raised the standards at 2m 18s, 7m 30s and 14m 18s and displayed the relics at 4m 18s, 9m 54s and 15m 30s.

The Candle Choir accounted for seven defeats on the mixed route. It reached the Chapel quickly but ran short of gold while building up. The defensive route kept Sentinels through the Chapel and entered the Gardens with 156 residents, compared with 244 on the mixed route. Advancing on every opportunity led to repeated defeats at the Wicker porter. At the 26m 18s cutoff the tribe still had 212 residents and 51 defeats. Holding the Indigo snail patrol until 250 marched let the same opening clear the porter at 17m 06s. Keep the distinction between available beds, residents and marching strength visible.

Reproduce with `AUTO_JOBS=1 INVEST=1 PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs` after building. Add `HOLD_GUARD=1` for the defensive route. Omit both investment flags for the baseline.

### Command tent and research follow-up

Run the defensive route with `COMMAND_TENT=1 HOLD_GUARD=1 AUTO_JOBS=1 INVEST=1 PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-gardens.mjs`. Buy the available studies and set Challenge before the Wicker porter, with a margin of 15 and one retry. While the orders are active, leave the decision to cross from floor 16 to Fen. The driver still makes other campaign decisions.

On the same seed the Gate fell at 5m 06s and the Gardens opened at 11m 54s. Fen kept patrolling until the target of 250 marching was met. The porter fell at 17m 06s without another defeat. The Orchard cleared at 19m 54s with 490 residents, 7 defeats, 7,283 gold, all three standards and all 13 non-Crown studies. That is one checkpoint earlier than the defensive route. The combined changes preserved the broad pace on this seed. The Crown now needs ten further residents after the final fight on this route.

### Future expedition

Use Rue’s shipping chart for a dock expedition. Let players commission a vessel with spare timber, gold and salvage, then choose an escort or survey voyage. Give both routes a first discovery for the Kin Hall and a local rare for the forge.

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
