# Guild Street — design

This is the source of truth for what the game is. It describes what the code does today. Anything that is not built is marked **Planned**.

See [balance and economy](BALANCE.md), [character production](ART-STYLE.md), [town architecture](ARCHITECTURE.md) and [rendering](RENDERER.md).

## Pitch

An idle RPG and tycoon set in Kesh. The player keeps a goblin guild on one street. Heroes delve, take West Gate requests and work the shops. The player answers the occasional flare, sells what they bring home, feeds them, and raises the buildings. It is a hobby of George Lin. No account, no server. The save lives in the browser.

## Core loop

1. Name the inn and meet the first goblin.
2. Send a party of one to four through the cellar gate.
3. They march, delve floor by floor, and walk home. You do not steer them in the tunnels.
4. A flare may ask for food, a tonic, gear, a rescue, or support. Answer it from the stockroom, pay a runner, or let them cope.
5. Loot and gold come home. Sell at the market, cook meals, forge blades and coats.
6. Spend gold and materials to raise the street. The day, the season, and the Cellars each have a goal on the board.

The first session is gentle. Tutorial safety blocks death and lasting injuries until forge construction starts. The first extraction cannot kill or maim. After that, a party only dies while you are away if that run was marked bold.

## Time, weather, offline

One game day is two real hours (`src/data/balance.ts`). A season is twelve game days: spring, summer, autumn, winter. Dawn is 05:00, when the guild sleeps and levels are announced. A new game starts at 16:45, dusk.

Weather is clear, cloudy, rain, fog, snow, or storm. It changes courier speed, threat, and tavern income. The street's light follows the hour and the weather. The renderers do not decide the weather. The sim does.

Offline catch-up uses the same rules at normal speed, never the debug clock. Gaps under 1.5 seconds are ignored. Under three minutes, progress happens quietly. Longer absences open a recap, capped at eight hours.

## Heroes and training

The first hero is a goblin. The roster also includes human, burrowkin, corvi, mirefolk, stonebound, elf, dwarf and drake. The four classes are Ranger, Rogue, Warrior and Mage. Version 1 saves still use scout, striker, warden and mage respectively. Each adventurer can train all four base classes and their eight branches. Only one class is active at a time.

Choose Original or one of three [species-specific appearances](art/wardrobe.webp) under a hero’s portrait. Stonebound have slate, basalt and marble with their own moss and rune colours. Corvi change plumage, Drakes change scales and Humans change their woven hoods. Keep each choice across class changes, on the street, at work and in the dungeon. A seed chooses the initial appearance. Saved choices retain the same slot. Appearance has no effect on equipment or stats.

Open a hero to inspect HP, strike, guard, grit, morale, power, kit and affinities. Hover, focus or tap a trait for its effect. A species has a favoured class (+4% power) and trade (+20% work rate). At level three Goblin Mage, Stonebound Rogue, Drake Ranger and Elf Warrior gain a story and +7% training power. The class root matches ranged kit for Rangers, a physical weapon for Rogues, a shield for Warriors and magic kit for Mages.

The active roster holds 12 until the fourth charter raises capacity to 16. The roster shows class XP and filters for All, Ready and Away. Ready means at home with at least half health, rested, free of a post and outside a standing order. Friends at 25 bond add 3% power per friend up to 9%. Close friends at 60 can protect one another. A rivalry at 20 makes shared floors 3% faster and improves loot by 4%. An off-duty hero at home may retire at level four or with two injuries. Odd retirement plaques add three percentage points of rest reduction and even ones add two points of legacy income.

A cleared floor awards 4 + floor XP before modifiers, with 5 extra on Chapel floors 9–13. The next level costs round(80 × 1.45^(level − 1)). At dawn, each level after the first grants a point. At level 12 a hero can spend 11 of the 12 points needed for both complete trees. One wild amber refunds the points. Materials spent on lessons stay spent.

| Path | Root at level 2, one point | Active at 4, two points | Passive at 6, three points |
| --- | --- | --- | --- |
| Class | +5% with matching kit | Hinge, +8% on odd floors or stages | Gloomsteel, weakness bonus rises to 18% |
| Species | +3% power | Amber, +8% and a species attack on even floors or stages | Saint-glass, fatigue immunity |

Each branch needs its own root. Actives fire automatically. Class and species choices persist through equipment swaps.

## Field notes and encounters

The fifth tab holds the Pedia and ledger. Meeting a creature reveals its page, location, toughness, counter and a recommendation from available heroes. Discovery follows the simulation even while the panel is closed. There are 13 dungeon and ten grassland creatures.

Matching a weakness adds 12% power once. Fire applies burn (+6% against light foes, +2% against heavy ones). Venom reverses those bonuses. Frost applies chill (+2%) and prevents fatigue. Toughness of two or higher inflicts fatigue (−4%). Effects expire with the encounter.

### Class book

After the first return, open Heroes, pick an adventurer and expand Class book. Pick a base class to reveal its two branches. Preview level, XP, spare points, maximum health and base power with current gear before switching. A new base class starts at level 1. Switching is free for a rested hero at home without a post or standing order.

The Cellar King’s defeat lets a level 6 parent sponsor either branch. On the first switch, copy the parent’s current level and lessons. The copied lessons already count against the new class’s point budget. No second material payment is needed. The new XP bar starts empty. Pending XP stays with the parent until dawn. A sibling always takes its starting record from the parent. Once opened, each branch keeps its own progress, including in older saves. Each uses the parent’s stat growth, training tree, affinity and gear rules. Its speciality adds ten percentage points to the encounter modifier when the foe has the weakness in parentheses.

| Parent | Branch | Branch |
| --- | --- | --- |
| Warrior | Ferryman (venom) | Bellguard (physical) |
| Ranger | Reed Scout (ranged) | Lookout (frost) |
| Rogue | Lockkeeper (magic) | Salvager (physical) |
| Mage | Glasswright (frost) | Lamplighter (fire) |

Levels, XP and both sets of lessons belong to the active class. Switching stores them intact. Unspent XP still levels the class that earned it at dawn. The hero keeps wounds, injuries, morale, work experience, bonds, kit and clothing. Highest level across all classes determines veteran dialogue, quirk capacity, retirement and shrine eligibility. Existing saves retain the active class and all its training.

### Hall tutor

A level-three hall after the King can sponsor a base class below level 6. Open the class book and select the active class. The tutor charges one gold per missing XP for the current level. The hero must meet the same rest, station and order checks as a class switch. The XP arrives now and settles at dawn in its original class. Already earned experience reduces the price. No payment is possible once the bar is full. The tutor never books another lesson automatically.

## Street focus

Frame the street like the expedition stages. Use a straight walking lane, upright painted frontages and an orthographic camera pitched down 25 degrees. Pan sideways at a fixed scale, following changes in terrace height. Preserve Z for foot placement, bridge crossings, the cellar descent and overlapping scenery. Centre the cellar arch, walking line and stair opening together. Use the same painted lamp heads and flicker as the guild steps on the two stone piers. Keep walkers, the playable road and shopfronts in focus. Stone coping should retain its joints. Let the nearest roofs and leaves soften into the frame. Distant districts lose contrast and detail with distance. Keep the amber glow close to light sources and leave the shadows on paving intact. Check both bridges and the guild in portrait and landscape. See [street rendering](RENDERER.md#street-edges-and-foreground-clarity).

## Panel environment standard

The visual reference for every expedition and workroom is the [Drowned Cellars and Chapel](../public/kesh/depths.webp). The [West Gate roads](../public/kesh/roads.webp), [Quay scenes](../public/kesh/harbour.webp) and [workrooms](../public/kesh/workshops.webp) carry the same painted material detail into daylight and interiors. A request uses the same location and creature in the live dock, the Parties board and the Pedia.

### Composition and light

- Use a side view with an uninterrupted horizontal walking surface in the bottom quarter. Show the contact plane with paving joints, worn edges, pools of light and small reflections. Ground actors near the front of the lane. Leave air below flying creatures and room above antlers and raised weapons.
- Separate three distances. Use darker framing at the sides, a readable middle distance with a single landmark, and softer, cooler forms beyond it. Keep the landmark visible between the two fighters. Keep faces and bright attack effects clear of competing highlights.
- Paint materials with warm light on edges, coloured half-tones and deep blue or plum shadows. Place each light at a visible source such as the sun, a lantern, the furnace or a rune. Let it pick out nearby stone, timber and metal. Keep the scenery a little darker than the actors. Preserve small texture and depth when reducing to the game grid.
- Keep text, progress and health indicators in the interface. Paint the empty environment separately from the hero, creature and effects so equipment, outfits and encounter changes never require a new background.

| Location | Landmark and colour | Encounters in order |
| --- | --- | --- |
| Clover Downs | Windmill, sunlit fields, distant roofs | Hare, rook, slug |
| Honey Crossing | Ferry, amber sails, reflected bridge lights | Wasp, boar |
| Old Sheepfold | Timber barn and hay against misty blue hills | Ram, wolf |
| Kingsward Barrows | Moonlit tomb, carved stones and cyan light | Grub, moth, stag |
| Broken Landing | Torn sail, stranded ferry and dawn fog | Rook, wasp, boar |
| Reedwater Pools | Stilt cottage, net poles and turquoise water | Slug, moth, wasp |
| Scarlet Ferry | Repaired red sail, merchant pennants and sunset | Wasp, grub, rook |
| Salt Road | Teal wagon and aqueduct below the pass | Ram, wolf, boar |

[Quay panel captures at phone width](art/quay-panels.webp) show the landing before repairs, the pools, the merchant ferry and the road.

Workrooms use the same visual treatment. Identify each trade from a prop or opening in the room, such as a map, cooking hearth, glass still, forge, market canopy or rose window. The East Gate looks into town and the West Gate looks into the valley. Leave floor space for the assigned worker. Show building grade separately.

### In-game references

These are captures of the game components at 320 CSS pixels per panel. Compare a new environment with the examples at this size before judging the full-resolution painting.

![All ten outdoor encounters in quest order, from the hare to the stag](art/panel-roads.webp)

![Eight staffed workrooms, from guild and tavern to both gatehouses](art/panel-rooms.webp)

### Scale, motion and review

Use the shared 28-cell character grid and original species heights. Road and room panels frame 8 × 3.2 world units. Crop the painted scene to fit without stretching, leaving a margin inside every atlas boundary. The dungeon adapts to its viewport and gains height for bosses. The dock follows the watched party or request, and switching or folding it never changes a battle outcome.

Check the following at 390 × 844 and at 320 CSS pixels wide, then on a physical phone before signing off device performance.

1. View each location with a hero and the actual encounter. Check the smallest flying foe, the stag, a four-hero wave and a boss with escorts. Verify that silhouettes, feet, shadows and the target remain distinct.
2. Follow a full attack cycle. Check wind-up, contact, projectile arrival, recovery and the next enemy closing the gap. The effects should meet the active monster even as its neighbour falls. Check reduced motion separately.
3. Switch between a live road request and a dungeon party. Check collapsed and expanded views, enlarged text, the health bars, Pudding and both arrows. The panel must leave controls reachable throughout resizing.
4. Review the guild and canal beside the expedition panels at actual play size. Check that the lighting, material detail and character scale belong to the same street. Save screenshots and run the mobile playtest.

## West Gate requests

After the first return, open Parties → West Gate. The live panel shows the request with its location, monster, stage and progress. When a dungeon party is out too, switch between its tab and West Gate without interrupting either trip. One rested hero can take a request alongside dungeon parties. Each stage contributes its share of encounter power. Meet the target to earn gold, amber, two supplies and a chance at kit. A failed request costs HP and extra rest. The ferryman's meal is taken at departure.

| Place | Work | Power | Time | Gold |
| --- | --- | --- | --- | --- |
| Clover Downs | Fetch the satchel | 12 | 3 min | 4 |
| Honey Crossing | Deliver a meal | 20 | 4 min | 9 |
| Old Sheepfold | Exterminate the pack | 34 | 5 min 20 s | 13 |
| Kingsward Barrows | Hunt the antler court | 84 | 7 min 20 s | 25 |

Kingsward pays two amber. Other roads pay one. Requests save their current stage and score and resolve during offline catch-up.

### The Reopened Quay

A separate chain on the same board opens after the Cellar King. Honey Crossing remains a standalone meal delivery. Completing each Quay job for the first time leaves a permanent change on the canal.

| Job | Power | Time | Gold | Goods ×2 | Street change |
| --- | --- | --- | --- | --- | --- |
| Mend the cable at Broken Landing once | 55 | 6 min | 16 | Hinges | Moored ferry |
| Fish at Reedwater Pools | 50 | 5 min | 11 | Meals | Market lamp |
| Deliver silverfin on the Scarlet Ferry | 65 | 6 min 30 s | 21 | Lamp oil | Stacked cargo |
| Escort a caravan on the Salt Road after the Abbess | 76 | 7 min | 23 | Ore | Flowers and a salt merchant paying 1g extra per ore |

Fishing also yields one basket. Delivery consumes a basket at dispatch, even on a loss. Fishing, delivery and escort remain repeatable. Existing saves start with no repairs and no baskets. The merchant also sponsors the fourth party once the hall reaches level 3.

### Reading the odds

The board averages the hero’s adjusted power over all stages. A range covers possible matchups for unseen creatures. Once all are known, compare the full precision score with the target, including ties. On return show the actual stage scores. The Pedia illustrates the current request when a creature inhabits several places.

Dungeon dispatch shows opening power and threat under current conditions. The party breakdown explains gear, set bonuses, known weaknesses, active skills and fatigue. The last return lists each member’s power per resolved floor before shared bonuses, the team total after modifiers, and the roll as a percentage of threat. Keep that snapshot when a hero changes gear. Elemental strikes have distinct trails or impact shapes. Reduced motion suppresses attacks.

## Parties and dungeons

A party is one to four heroes. The street starts with one party slot. They march to the gate, delve, and return. Base floor times are 300 seconds on the first four floors, 400 on bosses and 360 on the remaining floors. The march is 20 seconds and the walk home is 25.

### Slots and attack order

Each guild hall level grants a concurrent expedition slot. A level 3 hall with the Salt Road escort complete can field four parties alongside a West Gate request. Each outgoing party keeps its number until it returns. With three or more tabs, the dock shows party numbers and status, with the full name in the selected panel. The charter increases the living roster from 12 to 16. The hall and tavern show occupancy. Fill four parties of four, or leave a place for a road traveller or a stationed worker. A full roster in the field leaves nobody to take a road request. New beds still require hiring at the tavern.

Pick up to four adventurers in attack order. The leader stands closest to the foe. Roles start as Guard for Warriors, Strike for Rogues and Rangers, and Aid for Mages. Branches follow their parent. Open **Edit roles & order** to move a hero or assign a different role for this party. The preview updates immediately.

After the first return, **Fill party** can complete a draft when at least two adventurers are home. It keeps every existing pick and role. At each open position it tries each ready candidate against the first floor of the selected dungeon, with the next linked role. It keeps the highest projected team power at that step. The forecast includes class matchups and team effects. Players can edit, clear or send the result. Manual selection can override an order and the board names any orders that would be cancelled.

Tap a floor number to inspect the local threat, the floor note and the party breakdown. This leaves the entry floor unchanged. Green marks the predicted steady stretch. Later floors use the supplies and conditions available at preview time. The portrait strip follows attack order. Repeat and Bold are independent, with the risk of death called out when Bold is selected.

In a group, a Guard at the front, a Strike after Guard or Aid, and an Aid after Strike each gain 4% personal power. The bonus appears beneath the appropriate hero. A solo run has no formation adjustment. The game resolves the whole floor together and animates attacks in the selected sequence. Standing orders retain both order and roles. The last report includes each hero’s applied bonus.

The Drowned Cellars cover floors 1–8. Defeating the Cellar King opens the Sunken Chapel as a separate destination at depths 9–14. The Chapel teaches returning crews. Each successful floor from the Flooded Narthex through the Bell Stair grants five extra XP per hero before personal modifiers. The expedition forecast explains this bonus. Retreats and the Abbess use the normal XP rule.

**The Sluice Keeper’s Contract.** At F12 a West Gate courier offers a stained half-map. Accept it and complete any road request to find the missing leaf. Clear the Reliquary with Guard → Strike → Aid in the first three positions, then clear the Bell Stair with any crew. Both can happen on one run. West Gate pays three hinges and six slime jelly once. The clean orchard channel hints at Rue. The Gardens ledger still tells her story. The contract is optional and leaves dungeon unlocks unchanged.

| Floor | Name |
| --- | --- |
| 1 | The Wet Stairs |
| 2 | Slime Vaults |
| 3 | Smuggler Traps |
| 4 | The Drowned Stacks |
| 5 | The Cellar King (boss, drops the rusted crown) |
| 6 | The Understreet |
| 7 | The Broken Vault |
| 8 | The Old Gate |
| 9 | The Flooded Narthex |
| 10 | The Pew Rows |
| 11 | The Candle Choir |
| 12 | The Reliquary |
| 13 | The Bell Stair |
| 14 | The Drowned Abbess |
| 15 | Cracked Glasshouse |
| 16 | Dyers’ Beds |
| 17 | Hanging Nursery |
| 18 | Warm Cistern |
| 19 | The Shut Orchard |
| 20 | Mother of Rue |

Silencing the Abbess opens **Poison Gardens** on the expedition board. The Quay changes who brings the news. A fresh party starts at 15 with its own provisions and order. The Glasshouse is a gentle introduction to pollen. The steepest increases come through the Dyers’ Beds and Hanging Nursery. The cistern and orchard test the crew before Rue. Keep the reach penalty capped at depth 14 so that equipment, class weaknesses and formation can carry the later floors. See the [three garden environments and six foes](art/gardens.webp).

On floors 15, 18 and 20, violet pollen blows in as the second wave begins. Frost equipment prevents one cloud per run. Spend one packed tonic or walk the sheltered path for 20 seconds. Silence takes the path, including offline. The party can still spend its saved tonic on recovery. The garden ledger explains why Rue has been holding back the water. Clearing floor 20 frees her, sends the party home and plants a cutting by the apothecary. Repeats clear new roots from the sluice.

Loot is ore, rat leather, slime, hinges, mushrooms, and oil, plus gold. The King drops a seal and the Abbess drops a bell heart. Bring both trophies home for Unique recipes.

**Keep delving (standing orders).** A party sent with Keep delving goes back down on its own once everyone is home and rested (and at half health or better), whenever there is room on the board. Departure packs up to two meals and one tonic if available. An empty food supply reduces party power by 16%. This runs offline too, so a long absence is several runs, not one. The switch is on each party card; a party waiting at home shows as a card with a Stop button. Losing a hero cancels the order. Logic in `src/sim/orders.ts`.

Bold runs can kill heroes while you are away. The first extraction gives at least one shield charge. While shielded, death and lasting injury are blocked. Outside safety and shields, non-bold offline parties can still suffer lasting injuries.

## Flares

Three kinds: supply (food, potion, or gear), extraction, and support. A flare has a bark, a reason, a floor, and a timer (50 seconds). Supply can name a stockroom item.

You can send what they asked for, pay a runner (12 gold) or a rescue (36 gold), or let them cope. Coping keeps less loot. An unanswered supply flare raises the party's cope penalty. Couriers take 8 seconds if they are fast and 70 if they are slow, longer in bad weather.

Answering manually unlocks automatic supply orders for food, potion and gear. When enabled and stocked, these send a slow cart for eligible calls. Keep delving controls repeat departures separately.

## The larder and the market

The tavern cooks barley meals on a timer and earns a small daily income (4.2 gold per day at level 1 before time, weather and legacy modifiers). Meals and bitter tonics can be bought. The food cap starts at 6.

The market sells what the Cellars bring home. Prices can be nudged once a day, up or down, by a small fraction. Nudging is free. It raises prices by 15% with 55% probability and otherwise lowers them by 10% until dawn. Summer pays a little more. A lit forge pays a little more. The market face is pleased or put-off for the rest of the day.

## Gear

The four slots are weapon, armour, helm and off-hand. There are 210 pieces in ten grades from Scrap through Iron, Cellar-steel, Crown, Drowned, Amber, Runic, Starforged, Mythic and Unique. See `src/data/items.ts` for the recipes.

A mace takes one hand. Warhammers and greatswords take both, return displaced gear and count twice toward reach and sets. Bows take arrows, crossbows take bolts and throwing knives take coating. A staff or wand takes a fire orb or frost book. A one-handed melee weapon takes a shield or dagger. Ammunition, focus items and coatings are reusable. Returning heroes with automatic upgrades enabled keep their weapon family.

Three matching pieces can be reforged up to Crown. Later recipes use the upgraded forge. The deepest Chapel floors can drop grades six through nine. Every Unique recipe needs both the King's seal and the Abbess's bell heart. Unique items are excluded from automatic supply donations.

## Buildings and plots

The street order is guild, tavern, alchemist, forge, market, shrine, cellar gate. A new game starts with the guild, tavern, market, and gate at level 1. The forge, alchemist, and shrine start empty.

The alchemist is locked until the crown is in the hall and the market has been raised. The shrine is locked until three living heroes are in the book and one has reached level 4. Upgrades take 45 seconds and can ask for ore, mushrooms, slime, hinges or wild amber.

Construction costs 15,108 gold across all plots and upgrades before modifiers. Floor-count loot mastery tops out at +25%.

Two synergies exist. Guild beside tavern shortens rest. Forge beside market pays a little more.

### Inside and on duty

Choose Inside on a built plot. Each post accepts one rested hero without a party order. Release them to travel or change jobs. Training stays with that hero and post. The two watches share the gate upgrade. Construction pauses work.

| Post | Profession | Product |
| --- | --- | --- |
| Guild | Steward | Oil |
| Tavern | Cook | Meal |
| Alchemist | Apothecary | Tonic |
| Forge | Blacksmith | Ore |
| Market | Factor | Leather |
| Shrine | Acolyte | Wax |
| East and west gates | Guards | Hinges in the east, mushrooms in the west |

A base shift produces one item every 15 minutes. Upgrades add 18% speed each, additive with aptitude and Apprentice. Every two minutes on duty grants one XP and a finished job grants two. Related transactions such as forging or hiring count too. Rank caps at six. Apprentice adds 15% speed at rank two. At rank three a hinge unlocks double output every third production job. At rank four an amber unlocks a manual action that produces two items with a 30-minute cooldown. Both paid perks require Apprentice.

## Goals

The goal tracks are daily, seasonal and dungeon progress.

- **Today:** send a party, light the forge, answer a flare, or earn 18 gold. It rests once those are done.
- **Season:** hire a hero, raise a building, or clear 6 cellar floors. Seasons reset the counters.
- **Cellars:** reach floor 3, defeat the Cellar King, bring the crown to the hall. After that the next-step chain asks for a crafted piece, a third hero, a raised market, the shrine, the alchemist, then floor 7.

The guild itself levels from xp (thresholds 24, 60, 120, cap 4). Guild level 2 plus three supply runs unlocks Swift Errand (runners are faster). Guild level 3 plus two extractions unlocks Rope and Lantern (rescues cost less).

## Bounty board

Once the first party is home, the guild card shows three notices on staggered clocks: a quick job (half an hour, real time), one for today (until dawn), and one for the season. Each asks for floors cleared, gold earned, parties home, flares answered, or kit forged, counted from when it was posted. A quick job pays gold. Today's pays gold and one piece of kit; the season's pays more gold and two pieces a tier higher. Kit tier follows the deepest floor reached. Targets are configured in `BOUNTY` in `src/data/balance.ts`. Logic in `src/sim/bounties.ts`.

## Clock and presentation

The top bar shows the day (day index plus one), the clock, and gold. The tabs are Street, Heroes, Parties, Stock and Pedia. The ledger is inside Pedia. The gear button opens Settings with 85–120% UI scale, graphics quality and colour theme. UI scale persists locally and leaves camera framing, art density and game speed alone. Swipe the street to travel. Menus scroll vertically and the plot buttons wrap. The phone layout is a full-bleed street with a floating navy card. Wide windows put the card in a column.

Debug (`?dev=1`, seven taps on the clock, or backtick) can speed time, skip to night or noon, end the day, set weather, force a flare, add gold, fill the larder, place the crown, dress the goblin, and simulate hours away. While a flare is open, speed is capped at ×3.

### Menus and gameplay loops

**Reset save.** Settings offers Export save beside Reset save. Keep the scale reset independent. Name the inn before confirming a permanent reset, focus Keep playing first, and leave graphics, colour and scale preferences intact. On confirmation, write a fresh guild and return to naming the inn. The unsaved showcase omits these actions.

**Guild desk.** After the first expedition returns, Street gains a folded desk above the building selector. The header gives first victories priority, followed by unclaimed bounties and then the ready count. Opening the desk reveals the bounty board when payment is due, available and resting heroes, party capacity and supplies, return reports, active West Gate travel and the latest Street entry in the Ledger. Use the planner’s readiness rules so posted, tired, low-health and reserved heroes stay out of the ready count. Full capacity changes the planning shortcut to party tracking. Opening a shortcut never claims, spends or dispatches. The fold lasts for the session.

The desk separates the next street task from campaign progress. Morning reports put the totals first and fold longer entries. Returns keeps the latest run for each of the last eight distinct crews. First boss victories stay pinned until read, even if the same crew repeats overnight.

**Repeat support.** Automatic calls start off. Choose scouts or mercenaries, a daily limit of 24, 48 or 96 gold and a treasury floor of 0, 50, 100 or 500 gold. The default floor is 100. Only repeat parties qualify. Spending resets at dawn. Extractions and pollen decisions stay with the player. A queued class change takes effect after rest before repeat dispatch. Players can revise or cancel it in the class book.

**Stock.** Reserve materials for the next building level. Earlier reservations take priority as stock arrives. Selling, crafting, training and competing upgrades only use free stock. Building or releasing a reservation ends the hold. Gold stays available.

Start with a single dispatch form. After the first return, Parties opens three views. **Delves** holds active crews, repeat orders and the draft. **West Gate** holds requests, locked routes and the travelling hero. **Returns** combines the most recent dungeon and road reports with current readiness, injuries, supplies and actions for the next run. Changing the board view never pauses either trip. The live scene selector remains independent.

- **Prepare.** From Heroes, review class, training or kit. A ready hero can join the next draft from their profile. Adding someone preserves existing picks and role assignments. Keep Send as the explicit commitment. Use Fill to add ready heroes, or manually review resting and reserved heroes. Warn before overriding standing orders.
- **Provision.** The planner offers individual meals and tonics when short, at the current market price. A purchase adds to Stock and updates the forecast. Only dispatch packs the supplies. Stock groups related items and links to Market, Forge and the planner.
- **Respond.** Present the soonest expiring flare first, including when away from the board or scrolled below the choices. Show one alert banner and a count when several calls are waiting. Opening the banner takes the player to the choices. Show costs and actions before the expandable party message. Keep the draft intact.
- **Recover.** Returns links to injury care, the roster, Stock and the next draft. Completed, unclaimed bounties surface on Street and lead to the guild board. The player claims them individually.
- **Navigate.** Each goal carries a destination independent of its label. Selecting a named dungeon goal opens the corresponding forecast. Cross-links reveal their target even when folded. Roster → hero → roster restores the list position. Board section, forecast selection, filters and draft are temporary interface state. They do not change the save format.

Verify a fresh sign → starter profile → draft → dispatch → Forge goal → Stock → flare. For a full roster, check class tutoring, the return to the filtered list, intentional restocking and an inspected Gardens floor across board and stock changes. Repeat the phone layout check at 320 px with enlarged text.

### Text and values

Use Pixelify Sans 700 for major headings and Nunito Variable at 650–800 for decisions, names and numbers. Use Bitter Variable at 570–740 for narrative and report copy. Use 16 px for prose, at least 14 px for compact information at default scale and tabular figures for changing values. Aim for at least 4.5 to 1 contrast for ordinary text. Use an opaque or near-opaque backing over moving scenery. Spell out what a comparison measures. On the dispatch sheet, the first line identifies where the party starts and its safe range. The second names the inspected floor, power and threat. The player always enters at the beginning of the selected dungeon.

Keep the coin and objective visible. Below 461 px of street width the goal takes a row of its own. Measure the HUD and tabs before placing the dungeon and open sheet. Let long names wrap, reduce grid columns and put stock actions below the item when space is tight. Check Street, Heroes, Parties, Stock and Pedia at 320 and 390 px at 85%, 100% and 120%, then repeat on the wide side rail. Read “Illusion”, “1 Oil”, “18:58”, “5 / 6” and “+8%” at normal viewing distance.

## Art direction

Painted Kesh uses layered pixel scenery, grounded 3D workshop props, animated travellers, warm practical lights and a fixed camera pitch. See [Art style](ART-STYLE.md) and [Renderer](RENDERER.md). Pudding greets the player at the inn and lounges across the sheet rim, following it when lowered. Wide screens provide a small ledge beside the menu. Tap Pudding to hear the current tip, then tap again for a comment on the guild. Advice uses the panel colours and passes taps through. Keep clear of street arrows, the HUD and dungeon. Give the full-height sheet and modals priority. With reduced motion, switch directly between still poses.

## Platforms

Phone-first web, live at [https://gszlin-creator.github.io/guild-street/](https://gszlin-creator.github.io/guild-street/). Vite `base` is `/guild-street/`.

**Planned:** Steam, and the mobile stores, from the same static build (a Capacitor or Electron wrapper). Not started.
