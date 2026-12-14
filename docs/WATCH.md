# Tin Shield · The Last Shift

A solo watch in Kesh. The goblin keeps the same shield socket and silhouette from the Copper Kettle to the Way Hall. Class, bloodline, outfit and work tools can change independently.

## Rhythm

One activity advances every two seconds for up to eight hours away. A story choice freezes the activity. Defeat retreats to a safer training stage and spends four turns recovering. The player can also choose a cleared stage on the map. Optional advance moves on at the moment a stage clears and stops before each boss.

Each region has two patrols and a boss. Clearing Wet stairs unlocks Fen. Clearing Bell vault opens the second lamp even if a player has saved their light on Fen’s first rescue. Pip keeps the rope and Saff returns to the inn. Later regions tell their story through the route, enemies and guild badges. A completed region pays one guild reward.

| Region | Boss | Preparation |
| --- | --- | --- |
| Drowned Cellars | Rat king | Learn the third-turn surge. Bring the Lamplighter kit or forge a piece. |
| Copperworks | Iron keeper | Plating takes three off normal blows. Skills bypass it. |
| Mossbound Aqueduct | Root giant | Brace or evade the surge to stop tide healing. |
| Poison Gardens | Thorn stag | A tonic blocks venom damage during surges. |
| Emberdeep | Ash sentinel | Scorch burns through part of the armour bonus. |
| The Way Hall | Last herald | Silence removes a charge. Bring protection or evade the surge. |

Boss repeat rewards fall to 35%. Level gains taper above the local training range and gold falls with repeat clears. A level 1 Warden left on Wet stairs should reach about level 10 in eight hours. Profession stock starts at 500 of each item and capacity rises by 500 per tool rank. Older inventories are kept, including stock that exceeds new caps.

## Hero

Train any base class. The guild trial requires class level 5 and Sluice walk. Both paths keep their own XP, and switching removes any skill that requires the former path. Each base class at level 10 adds one power across the roster. Each equipped advancement earns XP alongside its base. A dual class requires two level 5 advancements and can be activated while playing either ingredient path.

| Class | Resource bonus | Paths |
| --- | --- | --- |
| Warden | Brace for extra Guard | Bulwark blocks and retaliates. Vanguard adds attack power. |
| Ranger | Extra Focus every sixth hit | Pathfinder dodges surges. Falconer adds damage and gold. |
| Mystic | Extra Mana on a surge | Oracle heals on casts. Invoker strengthens bursts. |

Select one to three skills in rotation order and up to two passives. Each move spends the indicated number of charges. The dual classes are Sanctum Knight, Briar Sentinel and Star Hunter. They grant healing, evasion and bonus cast damage respectively.

The first four regions unlock Ironhide, Mosskin, Emberblood and Moonmarked. Evolution is reversible and independent of class. Skin palettes distinguish the forms. The original green goblin always remains available.

## Trades, equipment and the bag

Select a site, trade and quantity. Make expands the recipe into an ordered list of gathering and processing cycles, crediting existing stock before ordering more. The plan guarantees at least the requested quantity when stock space allows. Tool yield and mastery can produce surplus. One order runs at a time. Replacing, cancelling or leaving the activity retains all completed output. The continuous mode uses available materials and stops on depletion or capacity.

The active job determines the work scene, including during a queued order. The Gear tool preview uses that same scene. Mining, woodcutting, fishing and runecrafting use the four strips in trades.png. Smithing, cooking and alchemy use the forge, hearth and laboratory in workshops.webp.

The quay, works, gardens and arch each have a separate inventory. Cooking feeds combat XP and recovery. Alchemy protects against surges. Smithing supplies tools and slot reinforcement. Runecrafting supplies slot inscriptions. The bag in Guild links back to each trade.

Trades displays the equipped work tool. Change opens that profession in Gear, where the player can forge, equip or return to the same trade. Each profession remembers its own tool. Equipment rewards from rescues still work alongside forging individual pieces. The Sunwarden forge requires the Rat king. Reinforcements and runes belong to the socket, so swaps preserve the investment.

## Dungeon panel and movement

Use Guild Street’s painted atlas strips and measured enemy gutters. Keep text off the painted lane. Place feet on the front paving with open space between actors. The stage contracts in management tabs. Avoid camera distortion and foreground blur.

The goblin in src/watch/rig.ts uses the original painted atlas sampled to a 64-pixel-high grid. The battle sprite fills about 54% of the panel height in ordinary fights. Use Guild Street’s bestiary height ratios for enemies and pull back for tall bosses. The painter samples enemy and scenery atlases on a comparable pixel grid, with zoom anchored at the paving. Keep the sampling grid independent of the on-screen size. The body, head, hat, shield, class emblem and seven tools share fixed anchors. New equipment needs one layer. Use the existing colour ramps for highlights and deep plum outlines. Head motion, shield push and tool swings use separate groups. Warden lunges, Ranger dashes and Mystic rises. Six effect families combine with class colours for the 18 active skills. Trades reuse swing or stir movement plus material effects. Reduced motion disables the animations. The simulation never depends on rendering.

## Verification

Run npm test and npm run playtest. The campaign tests simulate all three classes with staged gear and retries. These are balance fixtures, not estimates of wall-clock play time. The browser test starts from empty storage, advances the clock, rescues both characters, reloads in combat, advances a class and checks the trade, tool and inventory loop at four viewport sizes.
