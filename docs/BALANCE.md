# Guild Street | Balance reference

Use [Design](DESIGN.md) for the player loop. These are current rules, with unmodified values unless stated. A change to the simulation should include the corresponding table, test and player-facing description. The calculations below describe the implementation. They do not certify long-term pacing.

## What a decision buys

The guild starts with 12 gold. A first forge costs 32 gold and two ore, leaving a 20 gold gap before earnings. A hire normally costs 36 gold, or 31 in spring. At the first return a free hero can progress through the Cellars, take one road request or fill a post. A hero committed to a standing order cannot start a shift or request. One road journey can run alongside up to four dungeon parties after the Salt Road charter.

| Plot | Build | To level 2 | To level 3 |
| --- | --- | --- | --- |
| Guild | Open | 540 | 1,200 + 3 ore |
| Tavern | Open | 432 | 960 + 2 mushrooms |
| Alchemist | 90 + 6 slime | 1,680 | 2,400 |
| Forge | 32 + 2 ore | 1,008 + 4 ore | 1,680 + 4 ore + 2 hinges |
| Market | Open | 576 | 1,320 |
| Shrine | 80 + 3 hinges | 1,680 | Capped |
| Gate | Open | 380 + 3 hinges | 1,050 + 6 hinges + 4 amber |

All construction costs **15,108 gold**, 13 ore, 2 mushrooms, 6 slime, 14 hinges and 4 amber. Each step takes 45 seconds. The gate's two posts pause together. The shrine needs three active heroes including one at level four. The alchemist needs the crown installed and market level two. [Prices](../src/data/buildings.ts) · [Gates and formulas](../src/sim/derive.ts)

## Income, recovery and labour

- Passive tavern cooking takes 90 / level seconds, divided again by 1.35 in autumn. Pantry limits are 6, 10 and 14. Base gold per day is 4 × (0.65 + 0.4 × level), with night, weather, winter and legacy multipliers. The cook's shifts are separate.
- Base rest takes 200 / (0.7 + 0.3 × tavern level) seconds. Shared hearth multiplies by 0.85, legacy by at least 0.70 and hunger by 1.65. A fed hero at the initial tavern rests 170 seconds without legacy.
- Sale price multiplies base by 1 + 0.06 per market upgrade, 1.10 in summer, 1.08 with trade heat and the legacy factor. Round before the daily nudge. A free attempt has 55% chance of +15%, otherwise −10%, with a one-coin minimum movement where possible. Buyable supplies resell for at most their purchase price minus one. Autumn meals cost 75% before rounding.
- When out of food or tonics, a supply flare can buy a meal or tonic at the current market price and dispatch it immediately. Only the runner adds a delivery fee. Gear still requires spare stock.
- A shift takes 900 seconds divided by **1 + 0.18 per upgrade + 0.20 for aptitude + 0.15 for Apprentice**. At level one over eight uninterrupted hours this gives 32 batches, or 38 with aptitude alone. Time grants 0.5 XP/minute. Batches, successful manual specials and eligible completed transactions grant 2 XP each. Only automatic batches advance the third-batch bonus.
- Rank thresholds are 0, 8, 32, 72, 128 and 200 XP. Apprentice is free at rank two. After Apprentice, a hinge at rank three unlocks the extra unit every third batch. One amber at rank four unlocks a manual two-unit action with a 30-minute cooldown. Progress belongs to each worker/post pair. [Work](../src/sim/work.ts)

## Combat calculations

1. Add kit and trait adjustments. Kit vitality grants half its value in guard. Base power is 1.15 × strike + 0.8 × guard + 1.3 × level. Multiply by morale (0.84 + 0.0026 × morale score), archetype (0.92 + 0.08 × loot factor), set and training. Minimum power is one.
2. Training adds 4% for class aptitude, 7% for the four special combinations from level three, 5% for a trained matching stance and 3% for the species root. The bonuses add within this factor. Full matching tier adds a separate 8%. The warrior stance requires a shield.
3. For each foe start at 100%, add one weakness bonus (12% or trained 18%), active (8% on its turn) and elemental bonus, then subtract fatigue if applicable. A heavy fire-weak target hit with fire, ordinary weakness and no active gives 100 + 12 + 2 − 4 = 110%. A second matching school cannot double the weakness. [Training](../src/sim/training.ts)
4. Delves average encounter multipliers across all foe occurrences on that floor. Apply individual and friendship effects, group effects, flat support and archetype modifiers. No food multiplies power by 0.84. Reach is mean level + mean kit reach + 0.9 × (mean morale / 100 − 0.65). Each unit short adds 35% of threat, including fractional gaps.
5. Threat also scales with night (×1.20), winter (×1.08), weather and traits. Margin is adjusted power × a random factor in [0.90, 1.12) divided by threat. A party that stays clears at 0.78 or above, with bruising below 1. Retreat tolerance, protection and flares affect outcomes. The send preview omits several live modifiers. [Resolution](../src/sim/advance.ts)

| Destination | Floors | Base threats in order | Base duration |
| --- | --- | --- | --- |
| Cellars | 1–4 | 13, 20, 26, 37 | 300 s |
| King | 5 | 105 | 400 s |
| Understreet | 6–8 | 180, 255, 380 | 360 s |
| Chapel | 9–13 | 268, 294, 320, 353, 391 | 360 s |
| Abbess | 14 | 465 | 400 s |
| Poison Gardens | 15–19 | 390, 470, 541, 574, 594 | 360 s |
| Mother of Rue | 20 | 610 | 400 s |

The first King victory sends the party home and opens the Chapel as a separate route. The threat drop from 8 to 9 compares two destinations. A route to the first King takes 27 min 25 s including both walks at neutral speed, before delays. A cleared floor gives 4 + depth XP before traits, plus 5 on successful clears of floors 9–13. Base XP for a retreat excludes that bonus. The failed-floor award is max(2, ceil(0.4 × base)). Hero levels consume XP at dawn. Guild thresholds are cumulative.

## Roads and drops

Road score is the arithmetic mean of hero power × encounter multiplier over stages, with no dungeon margin roll. Equal to target succeeds. Win grants two goods, 12% chance of equipment and 15 seconds of rest. Failure costs ceil(max HP / 4), retains at least 1 HP and requires 45 seconds of rest. Honey consumes its meal regardless of outcome.

| Road | Stages | Target | Seconds | Gold | XP | Amber | Goods | Kit tier if rolled |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Clover | Hare, rook, slug | 12 | 180 | 4 | 3 | 1 | Mushroom | 1 |
| Honey | Wasp, boar | 20 | 240 | 9 | 6 | 1 | Tonic | 2 |
| Sheepfold | Ram, wolf | 34 | 320 | 13 | 9 | 1 | Leather | 3 |
| Kingsward | Grub, moth, stag | 84 | 440 | 25 | 12 | 2 | Hinge | 4, then 6–9 after Abbess |

Dungeon equipment chance is 3% + 0.6 percentage points per depth, or 25% on a boss, capped at 95% after modifiers. From floor 6 a 15% roll improves base tier by one within the normal Cellars/Chapel caps of 4/5. On floors 11–14 a separate 28% roll **on a successful drop** replaces the tier with 6–9 respectively. Unique remains a craft. After five crafts, ore recipes cost one less to a minimum of one. Loot mastery adds 5% per 40 cleared floors up to 25% at 200. [Gear](../src/sim/gear.ts) · [Roads](../src/sim/west.ts) · [Tuning](../src/data/balance.ts)

## Balance review

The earlier 48-seed sweep recorded three accessible roads with level-six Crown kit and four with level-nine Amber kit. Treat these as examples. Check weak matchups and mixed equipment too. At guaranteed success and immediate manual re-entry, Clover gives about 18.5 amber per hour versus 15.8 for Kingsward including rest. Check whether this early amber advantage is desirable before increasing late costs. Kingsward pays more gold and higher-tier gear. Track time to first forge, second party, King and first Unique across active and eight-hour offline sessions. Long-run pacing remains open.

## 13 December 2026 · Progression check

Ran `npm run sim:progress -- 8 30` on the existing balance with eight seeds per schedule. Times use the simulator’s day labels, where day 1 begins at first launch.

| Daily visits | Cellar King median | Chapel entry median | Drowned Abbess median |
| --- | --- | --- | --- |
| 3 | 2.6 | 8.6 | 10.6 |
| 8 | 2.5 | 6.5 | 8.5 |
| Hourly from 7 to 23 | 2.5 | 4.8 | 7.5 |

All 24 saves defeated the Abbess. The standard player bot skips West Gate requests and sells unreserved amber. It cannot establish the time to finish construction because the last Gate upgrade requires four wild amber. No baseline save maxed every building.

A separate 14-day comparison with one seed per schedule reserved four amber and attempted Clover Downs with a spare rested hero of at least 14 power. The three-visit and hourly saves maxed all buildings. The eight-visit save ended at Gate level two. This small comparison confirms the upgrade is reachable. It does not establish typical completion times. No rewards or costs changed in response to the runs.

## Reopened Quay · 13 December 2026

[Jobs and gates](DESIGN.md#the-reopened-quay). The 55-power repair is a bridge from Sheepfold to Kingsward. The initial projection cleared 236 of 288 level-six, untrained, tier-three heroes using eight seeds per species and class. Fishing is deliberately easier so a lost parcel can be replaced. Each win pays one amber. The 12% equipment roll uses tier 3 for repair and fishing and tier 4 for delivery and escort. XP is three times that tier. The ore premium applies once after rounding and does not stack. Cellar ore cannot be bought.

The dungeon forecast and floor resolution share the same power and threat calculations. Dispatch assumes current weather, time and supplies. The actual roll multiplies power by 0.90 up to 1.12. Changes to supplies and conditions can move the result. West Gate requests use the stage mean without a random power roll. The reference Kingsward case is in src/sim/quay.test.ts.


## Classes and formations · 13 December 2026

See [class book](DESIGN.md#class-book) for the twelve class records and [attack order](DESIGN.md#slots-and-attack-order) for the sequence. Tuning lives in PATHS in src/data/balance.ts.

- Each new advanced class copies the parent’s level and lessons on entry. XP starts at zero. Class specialities add 0.10 alongside other encounter modifiers, once per matching foe. This can apply without matching equipment. A new class draws no materials from the previous class and earns no XP while inactive.
- Multiply each qualifying member’s contribution by 1.04 before shared effects. All four qualifying raises their combined contribution by 4%. Apply this once, including when a party repeats. Re-evaluate positions among survivors. The extra charter never raises party size.
- Hall level 3 and the completed Salt Road escort unlock a fourth party and raise the living roster cap from 12 to 16. All parties share meals and tonics.

### Overnight charter check

Run `npx vite-node scripts/sim-charter.ts` for 48 simulated nights. Each arrangement uses seeds 100–107 with level-eight heroes, ordinary tier-five kit, a level-three hall and tavern, the charter and automatic gear changes off. Teams repeat the Chapel for eight hours with default roles. Values are means.

| Parties × size | Starting meals | Returns | Gold gained | Meals left | Floors cleared per hero |
| --- | ---: | ---: | ---: | ---: | ---: |
| 3 × 4 | 14 | 51.4 | 1,612 | 14.0 | 54.5 |
| 4 × 3 | 14 | 85.5 | 1,910 | 13.9 | 48.4 |
| 4 × 4 | 14 | 66.1 | 2,185 | 14.0 | 54.4 |
| 3 × 4 | 0 | 51.3 | 1,586 | 14.0 | 54.9 |
| 4 × 3 | 0 | 86.0 | 1,957 | 14.0 | 48.4 |
| 4 × 4 | 0 | 66.8 | 2,151 | 13.9 | 54.3 |

Four full parties earned about 36% more gold than three full parties while keeping personal progress within one floor per hero. This tests an equipped roster. Hiring and equipping the additional heroes takes time. The level-three tavern recovered from an empty larder in these runs. The result may differ with a smaller kitchen.

## Poison Gardens

Reach stops scaling at the Abbess’s depth of 14. Beyond that, rising base threat, longer stretches without food and changing enemy weaknesses set the difficulty. Otherwise a level 12 crew would pay an additional 210% of base threat at 20 compared to the same kit at 14. Regular Garden gear drops start at tier 6 and rise by one every two floors. The separate 28% roll on a successful equipment drop gives tier 9 throughout the Gardens.

Run `npx vite-node scripts/sim-gardens.ts` for 288 unattended expeditions. Each row uses seeds 101–124 for a Warrior, Ranger, Mage and Rogue with the same tier of ordinary gear, two meals and one tonic. Linked order is Guard, Strike, Aid, Strike. The branch crew uses Ferryman, Reed Scout, Glasswright and Lockkeeper. Counts are cumulative clears out of 24. A crew that turned back at the cistern still counts for the nursery.

| Level / tier | Formation | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 9 / 5 | All three configurations | 0 | 0 | 0 | 0 | 0 | 0 |
| 10 / 7 | All Guard | 19 | 0 | 0 | 0 | 0 | 0 |
| 10 / 7 | Linked | 20 | 1 | 0 | 0 | 0 | 0 |
| 10 / 7 | Linked branches | 22 | 3 | 0 | 0 | 0 | 0 |
| 11 / 8 | All Guard | 24 | 24 | 13 | 1 | 1 | 0 |
| 11 / 8 | Linked | 24 | 24 | 15 | 3 | 3 | 0 |
| 11 / 8 | Linked branches | 24 | 24 | 17 | 4 | 4 | 1 |
| 12 / 9 | All Guard | 24 | 24 | 22 | 17 | 17 | 9 |
| 12 / 9 | Linked | 24 | 24 | 23 | 19 | 19 | 13 |
| 12 / 9 | Linked branches | 24 | 24 | 23 | 19 | 19 | 14 |

Ordering helped this crew most at the cistern and boss. Branches offer a smaller advantage that depends on the mix of foes. This sample holds species and gear constant and does not measure the campaign time required to acquire that kit.

## Fresh campaigns through Poison Gardens

Historical baseline at b12753e · [48 campaign records](campaign.csv). All cleared Rue. These commands describe the original two schedules at that revision.

```sh
npm run --silent sim:campaign -- 6 12 8
npm run --silent sim:campaign -- 4 16 3 default,linked,branch
```

Each row starts a fresh town at 18:00 with one Ranger. The bot spends 20 minutes on the opening and five minutes per later visit. It uses ordinary town purchases, saves amber for training, sends the highest level heroes first, repeats expeditions, waits for steady forecasts to enter new regions and ignores flares. Offline gains are capped at eight hours. Milestones are elapsed hours sampled up to an hour apart. Seeds start at 4000 and increase by 131. Matching starts helps compare decisions, though different actions change later random draws. Small samples describe this bot's play style.

| Visits/day | Strategy | Runs | King | Chapel | Abbess | Gardens | Rue |
|---|---|---:|---:|---:|---:|---:|---:|
| 8 | Default roles | 6 | 33 | 63.6 | 158 | 167.1 | 178.5 |
| 8 | Linked roles | 6 | 33 | 64.1 | 150.5 | 162.1 | 168.5 |
| 8 | Early branches | 6 | 33 | 67.1 | 151 | 163.1 | 169.1 |
| 8 | Mage detour | 6 | 33 | 76.1 | 162.5 | 182.1 | 193 |
| 8 | Quay, three crews | 6 | 33 | 74.6 | 147.5 | 190.6 | 198.5 |
| 8 | Quay, four crews | 6 | 33 | 74.6 | 147.5 | 188.1 | 208.1 |
| 3 | Default roles | 4 | 59 | 106.5 | 189.1 | 224.6 | 241.5 |
| 3 | Linked roles | 4 | 59 | 112.6 | 197 | 230.1 | 233 |
| 3 | Early branches | 4 | 59 | 115.1 | 207 | 235.1 | 247.1 |

Table cells are milestone medians. The comparisons below use differences within individual runs or matched starts before taking the median.

- Across the first three strategies, median completion took 7.1 days at eight visits and 9.9 days at three. Chapel entry to Abbess took 83 and 84 hours respectively. The wait to enter the Gardens took 7 and 24.6 hours. Garden entry to victory took 8.5 and 9.5 hours. In 18 of 30 campaigns the party reached floor 20 within two hours of entering.
- Guard → Strike → Aid → Strike beat default roles on six of ten starts. Promoting eligible heroes as soon as they came home delayed victory against the same formation on base classes in nine of ten comparisons. Median delays were 16.5 and 20.5 hours. Check the cost of interrupting repeats and buying new skills separately before adjusting branch stats.
- The starter trained Mage to level four and returned to Ranger in a median 16.5 hours. The script checks restored Ranger progress. Median finish delay against early branching was five hours.
- Both Quay groups did the optional jobs. All six four-crew runs fielded four simultaneous parties, typically around hour 159. Splitting twelve heroes into target sizes 4/3/3/2 delayed the clear on four of six starts against three parties of four, by a median 6.5 hours across all six pairs. Test the value of the extra slot for parallel errands separately.

These baseline observations motivated the following tuning passes.

## Chapel and Gardens tuning

The same schedules and starting seeds were used for 48 runs per pass. Values are median elapsed hours across default roles, linked roles and early promotion, calculated per run. The last column counts arrivals at floor 20 within two hours of entering the Gardens. The two schedules cover 18 and 12 campaigns respectively.

| Pass | Visits per day | Chapel to Abbess | Wait for Gardens | Gardens to victory | Total to Rue | Fast arrivals |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 8 | 83.0 | 7.0 | 8.5 | 170.1 | 10/18 |
| First curve | 8 | 80.0 | 17.0 | 19.4 | 183.0 | 5/18 |
| Training | 8 | 66.9 | 9.1 | 19.4 | 163.1 | 4/18 |
| Final | 8 | 63.9 | 8.1 | 19.5 | 164.1 | 3/18 |
| Original | 3 | 84.0 | 24.6 | 9.5 | 238.1 | 8/12 |
| First curve | 3 | 88.4 | 32.0 | 11.0 | 237.6 | 1/12 |
| Training | 3 | 71.0 | 32.5 | 13.9 | 234.1 | 4/12 |
| Final | 3 | 65.0 | 15.1 | 24.5 | 218.1 | 1/12 |

1. The first curve lowered Chapel threats and raised floors 16–19 to 495, 541, 574 and 602. New branches inherited the parent’s level and lessons. The charter opened four extra beds. Lowering threat alone left most of the Chapel wait.
2. Four extra XP on successful clears of 9–13 moved the Chapel closer to the target. Players checking three times a day still waited a median 32.5 hours after the Abbess to enter the Gardens.
3. The final tuning gives five bonus XP, opens the Glasshouse at 390 threat, smooths floors 16 and 19 to 470 and 594, and gives a matching speciality ten percentage points. Rue remains at 610. A fourth pass reran the same settings after correcting the simulator to evaluate repeat orders in attack order. That correction affected optional Quay runs. The core medians held.

[Final campaign records](campaign-tuned.csv). All 48 cleared. The two Quay policies both recruit up to 16 after unlocking the charter. Fielding a fourth team beat stopping at three teams in five of six starts, with a median gain of 9.5 hours. This comparison includes the cost of optional jobs on both sides. It does not imply that doing the Quay is the shortest route to Rue.

We also ran [16 validation campaigns](campaign-validation.csv) from four new seeds on both schedules. All reached victory. Across the combined 18 matched comparisons, early promotion was faster eight times, slower eight times and tied twice at the sampling resolution. This supports a situational choice. The bot interrupts repeat orders to promote and always picks the same specialities. Try a human-led crew picking a branch specifically for the next zone before increasing the bonus again.

Reproduce the final comparison and the two validation groups with the following commands.

```sh
npm run --silent sim:campaign -- 6 14 8
npm run --silent sim:campaign -- 4 16 3 default,linked,branch
npm run --silent sim:campaign -- 4 16 8 linked,branch 9100
npm run --silent sim:campaign -- 4 16 3 linked,branch 9100
```

## Hall tutor

A new class needs 80, 116, 168, 244 and 354 XP to reach the next five levels. At one gold per missing XP, a fully funded 1–6 course costs at most 962 gold across five dawns. The tutor uses existing class XP and dawn settlement. Ordinary adventuring reduces the cost. The hall level and price multiplier are in PATHS. There is no automatic charge.

[Ten paired starts](tutor.csv) compared four-party Quay runs with optional lessons. The tutor policy reserved 500 gold, kept normal town priorities and bought available lessons during visits. Six controls came from campaign-tuned.csv. The four slower schedules used new control runs. Reproduce the groups with these commands.

```sh
npm run --silent sim:campaign -- 6 14 8 quay,tutor
npm run --silent sim:campaign -- 4 16 3 quay,tutor 9100
```

| Visits per day | Pairs | Median tuition | Median change in first Rue clear | Earlier clears |
| --- | ---: | ---: | ---: | ---: |
| 8 | 6 | 1,265g | −5.0 h | 4 |
| 3 | 4 | 1,225.5g | −8.5 h | 3 |

All ten tutored saves cleared Rue. The largest delay was 33 hours. Early spending, changing party composition and diverging random draws make the finish time uncertain. Keep the choice manual. The simulation tests tuition independently of the new Fill party helper, which does not change the underlying battle math.
