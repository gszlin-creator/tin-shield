# Which goblins should go?

## Recommendation

Keep automatic patrols and the field-order interface. Rebuild how a field party is selected and how an encounter is resolved behind those controls. Start with two test sites, the flooded gate and the high pass. Leave the rest of the campaign available as a comparison. This is a proposal for after the Brackenreach playtest.

The current game has a satisfying answer to “What do I press when the enemy charges?” It has a weak answer to “Why did I bring a Bugbear to this particular mountain?” More enemy health would make the first question recur more often. It would do little for the second.

**The most important change is to give every place a problem that several kinds of goblin can solve differently.** A flooded gate might need someone to reach the sluice, someone to hold it, or someone to drain the room. A player should recognise a good option from the picture, understand the risk from a sentence, and see the outcome in the painting.

## What the new build actually does

The [patrol](../src/horde/tribe.ts) resolves a beat every two seconds. Its heavy attacks, standing orders, equipment, food and wounds support long unattended sessions. It pauses for a field battle while the Den and quay continue working. [Field orders](../src/horde/expeditions.ts) use their own resolve and defence model. They read the roster, power, guard, formation, calling, escort and selected shrine effects at departure. A raid shows at most twelve deployed fighters, but its starting strength still comes from the whole army. A warband rewards a lead line and punishes repeating an exposed move. An invasion adds a supply cost, harder opposition and two reserve commitments.

Three aspects matter for growth.

- Field roles mostly contribute if at least one fighter of that role is present. A token specialist can earn the whole bonus. Raid size currently limits the visible contingent, not the power contributed by the larger force.
- Formations and escorts influence damage, survival and information. Every enemy still speaks the same three-move language. The battlefield mostly changes the order of moves. There are local exceptions such as splinters.
- A close victory and an immaculate victory pay the same. Spare resolve and unused reserves have no lasting value. This is why a fast offensive choice often beats a careful thematic one.

## Evidence from the playable build

Run `node_modules/.bin/vite-node scripts/audit-combat.ts` from the repository root. The [audit](../scripts/audit-combat.ts) seeds eight armies, each with one core troop type occupying up to 440 slots plus the Chief, using the normal slot weights. Each fights eighteen story raids, six warband encounters and six sieges independently. It fixes exile, enables the travel gates and resets the fight each time. No loot, wounds, learned callings or player experience carry forward. The first two policies never spend reserves. The last calls a reserve if resolve is below 60 and a company is available.

| Orders | Raids won | Warbands won | Invasions won | Mean resolve after invasion | Turns per invasion |
| --- | ---: | ---: | ---: | ---: | ---: |
| Always push | 138/144 | 32/48 | 1/48 | 0.5 | 4.02 |
| Answer the visible intent | 144/144 | 48/48 | 48/48 | 52.9 | 5.96 |
| Answer intent and rally when hurt | 144/144 | 48/48 | 48/48 | 56.4 | 5.75 |

These are deterministic scenario counts, not player win rates. In particular, a 440-slot army is wildly overqualified for early Kesh. The all-push policy tests whether a trivial habit can succeed. The matched policy tests whether the same response rule can solve every situation. A player who enjoys idle play should often win an easy raid. A player facing the decisive mountain fight should have a reason to question their usual plan.

**There is a real speed and safety trade already.** Across thirty fights per type, Archers averaged 3.27 turns and 77.5 resolve. Shields averaged 4.17 turns and 94.1. Both cleared every encounter with the reserve policy. A second sweep held the eight armies fixed across three sieges outside the teaching cities, with each escort separately.

| Escort | Mean resolve left | Mean turns | What the player is buying |
| --- | ---: | ---: | --- |
| None | 55.0 | 5.46 | Baseline |
| Twigwing | 64.9 | 5.63 | Volley protection and extra warning |
| Divebomber | 57.8 | 5.00 | Front-loaded damage |
| Falsebeard | 66.8 | 5.67 | Repairs on Hold |
| Breacher | 58.0 | 5.13 | Punish fortifications |
| Mossback | 71.3 | 5.75 | Reliable protection |
| Cragfist | 57.3 | 5.29 | Pressure on Push |

All 168 cases won. The script follows a rule that cannot exploit a Twigwing’s second forecast. The reserve threshold can also make a safer army finish later. Use these results to ask a human tester *when* they would swap, not to rank the six escorts.

A separate fresh Chromium touch run on a 390 × 844 viewport reached floor 20 in 17m06s of accelerated game time and the Outer Light in 21m36s with 600 residents, no defeats, 642 taps and no browser errors. That run used drills, investment, the command tent and river trade. It preceded the final field-contract and chart polish. It checks the old route still works. It says little about how quickly a human will learn the new controls.

## How other games handle a growing roster

I compared published game designs with open rules, developer data and independent player tools. Direct Steam listing access was unavailable. Community calculators below describe the dimensions players compare and may differ from current game versions. I did not play or benchmark these external games during this review.

### Fire Emblem Fates · make two similar recruits feel different

A large roster becomes manageable when a class predicts a job, a named character has personal strengths, and a relationship changes how two characters work together. Fates separates supporting an adjacent attack from pairing up for protection. That gives the same units a reason to fight separately on one turn and together on another.

The [community class data](https://github.com/robbiehub/fates-calculator/blob/3054d8c30c6eb885753910b8613bcc168c8931d6/src/assets/classes.json) contains 62 entries. Its Knight and Sky Knight both sound like armoured fighters. The listed class growth contributions for defence, resistance and speed are 20/0/5 and 0/20/15 respectively. These are growth contributions, not damage percentages. An [independent roster planner](https://github.com/Athnir/Fire-Emblem-Roster/blob/a79a4c4e541a726e008375192551a1ee509bf312/src/logic/pairUpResolution.ts) separately resolves a character’s support contributions by rank and family. Those are useful dimensions to separate.

For Goblins!, keep a small number of jobs as the main sorting order. Put a goblin’s culture and character underneath the job. A Shield and Mossback can both anchor a gate. The Shield is cheap and lets you bring a second team. The Mossback can shelter a crew through falling rock. A named leader changes the use of the team. Brindle, for example, might turn a protected retreat into a rescue. Show the one change the pairing makes here. Avoid a unique numerical matrix for every possible pair.

### Total War: Warhammer · decide who can actually fight

Mass battles make frontage, armour, reserves and interference matter. Two hundred fighters at the mouth of a culvert cannot all swing at once. An [independent Warhammer III duel model](https://github.com/vladyskai/wh3-duel-simulator/blob/0086d34b1ed6052bc5bded91a05ff09f1763e552/js/model.js#L5-L29) distinguishes ordinary and armour-piercing damage. Its [unit research](https://github.com/vladyskai/wh3-duel-simulator/blob/0086d34b1ed6052bc5bded91a05ff09f1763e552/docs/unit_battle_research.md) explicitly treats the number of ranks in contact as an empirical question. Use that distinction without claiming to reproduce the engine.

Give a narrow crossing two occupied positions, a plain three, and a siege three plus a reserve. Count the goblins that can actually reach the fight. The rest carry supplies or relieve a tired group. A huge horde gains endurance, options and a magnificent horizon of banners. It cannot multiply the damage of one knife in a drain. Simulate groups and animate a bounded number of representatives.

### Battle for Wesnoth and Unciv · terrain with visible causes

[Wesnoth’s manual](https://github.com/wesnoth/wesnoth/blob/a23b326bbd78c7ef51653d31b17c222a911da661/data/core/help.cfg#L565-L570) connects terrain to defence and movement per unit. Its [upkeep rules](https://github.com/wesnoth/wesnoth/blob/a23b326bbd78c7ef51653d31b17c222a911da661/data/core/help.cfg#L217-L222) connect expansion to the ability to sustain experienced fighters. [Unciv’s battle rules](https://github.com/yairm210/Unciv/blob/bf3fe836a37b93eefd6cf4ef1f556da486b7a66e/core/src/com/unciv/logic/battle/BattleDamage.kt#L152-L167) derive flanking from actual neighbouring attackers and track fortification separately.

The phone-friendly translation is to make positions explicit and few. “Hold the bridge” buys time for a flank. “Cross the ridge” opens a second approach. Fortification is a thing in the art that can be bypassed or broken. A road built by a trading partner might let a heavy unit arrive on time. A captured road might need its bridge repaired. That connects Council decisions to tactics without adding a diplomacy stat.

### Melvor Idle and Yet Another Idle RPG · plan the unattended hour

A [community Melvor combat simulator’s stat interface](https://github.com/mythridium/combat-simulator/blob/7e3e403297c0acc98022c651b74e94a24d9d47f6/src/app/stores/stats.store.ts#L3-L25) tracks attack and spawn intervals, auto-eating thresholds, area mitigation, summoning and loot. Its [README](https://github.com/mythridium/combat-simulator/blob/7e3e403297c0acc98022c651b74e94a24d9d47f6/README.md) warns about accuracy and maintenance. That is evidence of player demand for planning tools, not an authoritative combat specification.

[Yet Another Idle RPG](https://github.com/miktaew/yet-another-idle-rpg/blob/e3356432ad5112f30842cfe6a6b5c3a4ced77de9/src/locations.js#L546-L563) links narrow spaces to evasion penalties and a matching skill. Its [stances](https://github.com/miktaew/yet-another-idle-rpg/blob/e3356432ad5112f30842cfe6a6b5c3a4ced77de9/src/combat_stances.js#L75-L123) exchange attack speed, strength, target count and stamina. A wide swing has a reason to exist in one room and a reason to stay sheathed in another.

For this game the useful comparison is likely to be “more orchid attempts” versus “enough Tonic left for the night”. Show recent clear time, supply consumption, a range of expected attempts and the withdrawal rule. Mark these as estimates. Keep hero scouting qualitative before a first encounter. After a clear, observed numbers are the reward for learning the route. A recurring assignment should stop safely when the selected reserve is reached.

## A proposal to test next

Give every formation one primary job, one way to deal with the environment and one memorable exception. Author two environmental features per encounter at most. Show their actual effects in words. The following are proposals.

| Place and visible problem | Useful first choice | Alternative | What changes on screen |
| --- | --- | --- | --- |
| Flooded gate, rising water | Twigwing crosses to release the latch | Falsebeard repairs a pump, or Shields buy the crew a turn | The waterline falls or a second walkway opens |
| Plains ford, exposed supply cart | Archers cover the ford | Raiders cut the ferry rope and change the approach | The cart moves, or the ferry drifts across the lane |
| Highrook, sudden crosswind | Scout the safe flight window | Rope a Bugbear to the bridge as an anchor | A windsock shows when flight is safe |
| Khazdrum, armoured drill | Breacher cracks the casing | Rogue interrupts a turn for the engineer to reach a lever | The casing opens and the attack changes |
| Stillwake, falling stone | Mossback covers a rescue | Cragfist opens a shorter exit | Rescue more people or finish sooner |
| Saltwick, incoming tide | Withdraw with cargo on the last dry turn | Call reserves and save the crew as well | Cargo and people appear separately on the boat |
| Future jungle, airborne spores | Witch prepares a brew | A summoner sends a spirit ahead, or a mundane party burns a trail | Clear air creates a safe route for the next group |

Use this same vocabulary at each scale. A raid spends a **real twelve-slot budget** and picks two small teams. Helpers count. A warband assigns a centre and flank to protect a particular person, place or cargo. An invasion commits companies to two objectives while keeping one relief force. Auto patrols repeat a proven route with its chosen supply limit. Pausing a field order should show where the idle army went.

On the phone, lead with the destination, the problem, two suggested approaches and **Use last party**. Filter to relevant troops, keep **Show everyone** available and display the cost of replacing a team beside the choice. One tap should explain the affinity. Avoid forcing the player to read forty unit sheets. On desktop, use the extra panel to compare the selected and proposed party. Keep the same controls and ordering.

## What to build and what to leave alone

| Option | Benefit | Risk | Verdict |
| --- | --- | --- | --- |
| Adjust hit points and damage only | Cheap, fast balance patch | Everyone still answers the same three prompts | Use only for outliers |
| Rebuild deployment and encounter objectives behind the existing orders | Distinct jobs, room for new cultures, keeps saves and phone controls | Needs a bounded test of slot costs and objective clarity | **Prototype first** |
| Replace all combat with a tactical grid | Deep positioning and individual movement | Pinpoint taps, long battles, large art and pathfinding costs, awkward offline resolution | Defer unless the two-site prototype fails |

Before expanding the roster, compare an all-purpose army with at least two equally affordable local solutions per site. Check the twelve-slot limit with a thousand reserves, a missing specialist, a fresh save and a returning save. Test whether a player can name the danger, explain their selection and recognise the result without a wiki. Measure clear time, food, rescue count, intervention count and failed attempts separately. If the same plan wins fastest and cheapest everywhere, revise the objectives before adding another class.

## After the field rebuild

The earlier numbers describe the baseline. Re-run the same single-type comparison with `node_modules/.bin/vite-node scripts/audit-combat.ts`. The intent-only rule now wins 124/144 raids, 45/48 warband fights and 29/48 invasions, or 198/240 compared with the previous 240/240. Always pushing wins 55/144, 28/48 and 0/48 respectively. Calling reserves whenever hurt without checking the task can waste a vital turn. These figures are diagnostic scenario counts, not win rates for people.

Run `node_modules/.bin/vite-node scripts/audit-terrain.ts` for a controlled comparison. Each party fills twelve slots on the same save with the same order policy. The third story encounter at each raiding site gives the following final resolve. Zero means defeat.

| Ground | Shields + Raiders | Bugbears + Archers | Local picks |
| --- | ---: | ---: | ---: |
| Flooded gate | 91 | 60 | 91 |
| Crosswind | 69 | 84 | 84 |
| Armoured drill | 91 | 33 | 96 |
| Rockfall | 44 | 35 | 88 |
| Rising tide | 49 | 88 | 100 |
| Rain channels | 13 | 0 | 67 |

Local picks deliberately gives a new player a competent starting point. The next playtest should check if it makes manual drafting too easy to ignore. Try keeping the same team through Highrook and Khazdrum, then bring one local specialist and keep the other place for a favourite fighter. Check the cost in turns and lost resolve. Early access to a site does not guarantee that every party can clear it.

The campaign regression now gives each of eight main armies a common pool of six fighters per other type. It exercises both political routes and both verdicts with tactical orders. The separate audit still uses pure single-type forces. This distinguishes a viable campaign from the old requirement that every single troop type win every fight by following the same rule.

## Combat and balance review · second pass

The earlier audit above is a baseline. The repeatable comparison below covers the third encounter at each raid site. Numbers are remaining resolve out of 100. Zero is a loss. The first two parties each cost 12 slots. The rightmost columns average the 28 unordered two-type combinations without upgrades, grouped by whether a team can complete a task in one order. These averages include losses. Different troop costs can leave spare slots, and the pair sweep uses the previews to choose orders, so compare like columns.

| Site | Shields + Raiders | Bugbears + Archers | Local picks | One-order route | Slower routes |
|---|---:|---:|---:|---:|---:|
| Kesh | 91 | 60 | 91 | 90 | 67 |
| Highrook | 53 | 68 | 68 | 70 | 46 |
| Khazdrum | 70 | 0 | 71 | 76 | 9 |
| Stillwake | 27 | 18 | 55 | 70 | 22 |
| Saltwick | 29 | 76 | 79 | 80 | 17 |
| Ivara | 27 | 0 | 74 | 68 | 9 |

The two-type sweep repeats with an upgraded settlement, for 336 trials altogether. All 168 upgraded pairs cleared with this policy. In Ivara the one-order parties still averaged 78 resolve and the rest 31. That difference matters on repeat contracts where 60 earns the extra cargo. The slower groups can recover through preparation. In a first tuning attempt all 15 slower pairs without upgrades lost in Ivara. Replacing a charge with a fortified opening in the sequence helped bring that down to two.

The single-type stress test produced 118/144 raid, 45/48 warband and 36/48 siege victories by matching intent alone. Always pushing yielded 44/144, 28/48 and 0/48. Spending reserves whenever hurt still wastes turns against unfinished objectives. Shields won all 30 in the reserve-policy sample with 57.1 average resolve. Their reliability is a balance risk to watch alongside Local picks removing much of the drafting challenge. These results describe the test policies and seeded armies. They cannot predict a player's win rate.

Run the three scripts with node_modules/.bin/vite-node using scripts/audit-terrain.ts, scripts/audit-raid-pairs.ts and scripts/audit-combat.ts. See [the review log](REVIEW-LOOPS.md) for the mobile journeys.

## Draft and Shield retest

Main army uses the two largest lines by slot cost. With 24 of each type in the audit this gives Fomirelins and Hobgoblins. The two local specialists must now be selected by hand. The table shows final resolve under the same task-first pilot in the third raid of each site. A zero means defeat.

| Site | Main army | Shields + Raiders | Bugbears + Archers | Both local specialists |
|---|---:|---:|---:|---:|
| Kesh | 58 | 89 | 60 | 89 |
| Highrook | 35 | 49 | 68 | 68 |
| Khazdrum | 75 | 67 | 0 | 71 |
| Stillwake | 57 | 24 | 18 | 55 |
| Saltwick | 75 | 24 | 76 | 79 |
| Ivara | 8 | 22 | 0 | 74 |

A specialist can secure the crossing quickly. At Khazdrum the heavier pair still leaves with four more resolve. In the 336 pair trials, ten unupgraded pairs lost across three sites. Every upgraded pair could still clear with this policy. Matching intent alone in the single-type audit won 117/144 raids, 45/48 warband fights and 35/48 sieges. Pure Shields still led the reserve policy at 28/30 and 45.2 mean resolve. Lords and Hobgoblins followed on resolve at 39.9 and 39.2. The cap affects new deployments. In-progress fights retain their starting guard.
