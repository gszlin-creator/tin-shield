# Tin Shield · The Last Shift

A solo watch in Kesh. The goblin keeps the same shield socket and silhouette from the Copper Kettle to the Poison Gardens. Class, bloodline, outfit and work tools can change independently.

## Rhythm

One activity advances every two seconds for up to eight hours away. A story choice freezes the activity. Defeat resets the opponent and spends four turns (eight seconds) recovering to full health. Trades can run during recovery. A third consecutive defeat on the same stage sends the goblin to the nearest earlier patrol, skipping bosses. Wet stairs always retries. A win or a change of stage clears the streak. Green numbers report actual HP restored, including victory healing, separately from incoming damage. The player can also choose a cleared stage on the map. Optional advance moves on at the moment a stage clears and stops before each boss.

## The descent through Kesh

Use Guild Street’s 20 floors in order. The map groups them into six chapters for the existing badges, trade gates and evolution unlocks. Clearing The Wet Stairs unlocks Fen. Defeating the Cellar King opens Saff’s rescue and the Sunwarden forge. Pip keeps the rope and Saff returns to the inn. The last fight frees Mother of Rue and opens the sluice. The Way Hall is reserved for later.

| Dungeon | Chapter | Floors | Final opponent | Preparation |
| --- | --- | --- | --- | --- |
| Drowned Cellars | Drowned Cellars | 1–5 | Cellar King | Learn the third-turn surge. Bring the Lamplighter kit or forge a piece. |
| Drowned Cellars | Understreet | 6–8 | Gate warden | Plating absorbs three damage from ordinary hits. Skills bypass it. |
| Sunken Chapel | Sunken Chapel | 9–11 | Candle wisp | Brace or evade the surge to stop tide healing. |
| Sunken Chapel | Bell Tower | 12–14 | Drowned Abbess | Silence removes a charge. Bring protection or evade the surge. |
| Poison Gardens | Poison Gardens | 15–17 | Wicker porter | Scorch burns through part of the armour bonus. |
| Poison Gardens | The Orchard | 18–20 | Mother of Rue | A tonic blocks venom damage during surges. |

The floor names and notes come from `src/data/dungeon.ts`. Pick one enemy from the original wave roster in `src/data/monsters.ts` for each solo fight. The campaign tests check those pairings. Use the cellar, gate and chapel strips in depths.webp, then the greenhouse, pools and root wheel in gardens.webp. Keep profession backdrops for work. Atlas cells 13–15 are combat effects. The left health bar names the goblin’s class and the right names the opponent.

Version 3 maps existing saves by chapter. Players who cleared the former second stage retain the equivalent Drowned Stacks clear and the added early floors. Partial progress goes toward the Slime Vaults and Smuggler Traps. Reward claims, class choices, work orders and inventory stay intact.

Boss repeat rewards fall to 35%. Level gains taper above the local training range and gold falls with repeat clears. A level 1 Warden left on Wet stairs should reach about level 10 in eight hours. Profession stock starts at 500 of each item and capacity rises by 500 per tool rank. Older inventories are kept, including stock that exceeds new caps.

## Hero

Train any base class. The guild trial requires class level 5 and Sluice walk. Both paths keep their own XP, and switching removes any skill that requires the former path. Each base class at level 10 adds one power across the roster. Each equipped advancement earns XP alongside its base. A dual class requires two level 5 advancements and can be activated while playing either ingredient path.

| Class | Resource bonus | Paths |
| --- | --- | --- |
| Warden | Brace for extra Guard | Bulwark blocks and retaliates. Vanguard adds attack power. |
| Ranger | Extra Focus every sixth hit | Pathfinder dodges surges. Falconer adds damage and gold. |
| Mystic | Extra Mana on a surge | Oracle heals on casts. Invoker strengthens bursts. |

Equip one to three class skills and up to two class passives. Each move spends the indicated number of charges. The dual classes are Sanctum Knight, Briar Sentinel and Star Hunter. They grant healing, evasion and bonus cast damage respectively.

### Bloodline and Form

The first four chapters unlock Ironhide, Mosskin, Emberblood and Moonmarked. Evolution is reversible and independent of class. Skin palettes distinguish the forms. The original green goblin always remains available.

Form is a separate, reversible choice. Its passive applies automatically in patrol combat. Select Skills → Form skills to add or remove the current form’s active.

| Form | Clear floor | Passive | Active |
| --- | --- | --- | --- |
| Goblin | Starting form | Scrounger adds 1 gold per victory | Pocket sand evades a hit |
| Hobgoblin | 5 | Drilled adds 1 armour | Shield wall blocks 12 |
| Bugbear | 8 | Thick hide adds 16 max HP | Bear hug heals 6 |
| Goblin Lord | 14 | Rally heals 3 after a win | Goblin toss launches one lesser goblin |
| Goblin King | 20 | Royal levy adds 3 gold per victory | Goblin volley launches two lesser goblins |

Each two-second combat beat resolves one auto or one queued skill. Autos add charge. A full meter at the start of a beat spends that beat on the skill, including its power scaling. The skill adds no auto charge or on-hit triggers. For example, Shield echo normally follows three Warden autos on beat four. Bonus charge and Silence can change the count.

The global queue repeats in slot order across all classes. Each class remembers its own three skill choices. The optional fourth slot follows the current form. Empty slots are skipped. Move a skill up with its arrow to reorder the shared slots. Editing the order resets charge and starts the sequence again. The highlighted row shows the next cast. All skills draw from the current class resource. Pausing, offline progress and reloading use the same queue. Rescue choices remain manual.

## Trades, equipment and the bag

Each class remembers a six-slot combat kit. The first switch to an untrained class copies the current equipment. Subsequent switches restore that class’s last choices. Unlocks, socket investments and profession tools are shared. Existing saves keep their original head, coat and shield and start with neutral wraps, boots and token.

| Slot | River set | Sun set |
| --- | --- | --- |
| Main hand | River grips add 1 power | Sun gauntlet adds 4 damage on casts |
| Boots | Reed runners grant an extra charge every fifth attack | Sun greaves dodge every seventh attack |
| Accessory | Study charm adds 2 base XP per win | Guild seal adds 2 base gold per win |

The gauntlet leaves the shield free for all three combat styles. Rescue Fen or forge the river set to unlock its supporting pieces. The second rescue or a full sun set unlocks the sun pieces. Forging the three individual armour pieces allows equipping the trio together. The three supporting slots can also be changed individually at home. Their bonuses apply to training combat.

Select a site, trade and quantity. Make expands the recipe into an ordered list of gathering and processing cycles, crediting existing stock before ordering more. The plan guarantees at least the requested quantity when stock space allows. Tool yield and mastery can produce surplus. One order runs at a time. Replacing, cancelling or leaving the activity retains all completed output. The continuous mode uses available materials and stops on depletion or capacity.

During an order the Now strip shows the active profession, tool and remaining cycles. The recipe controls below it can describe a different step. The active job determines the work scene, including during a queued order. The Gear tool preview uses that same scene. Mining, woodcutting, fishing and runecrafting use the four strips in trades.png. Smithing, cooking and alchemy use the forge, hearth and laboratory in workshops.webp.

The quay, works, chapel and gardens each have a separate inventory. Cooking feeds combat XP and recovery. Alchemy protects against surges. Smithing supplies tools and slot reinforcement. Runecrafting supplies slot inscriptions. The bag in Guild links back to each trade.

Trades displays the equipped work tool. Change opens that profession in Gear, where the player can forge, equip or return to the same trade. Each profession remembers its own tool. Equipment rewards from rescues still work alongside forging individual pieces. The Sunwarden forge requires the Cellar King. Reinforcements and runes belong to the socket, so swaps preserve the investment.

## Dungeon panel and movement

Use Guild Street’s painted atlas strips and measured enemy gutters. Keep text off the painted lane. Place feet on the front paving with open space between actors. The stage contracts in management tabs. Avoid camera distortion and foreground blur.

### Character and equipment

Use the painted goblin in `public/kesh/watch.png` at a density of 64 pixels per character cell. Keep the ear tips, eyes, scarf and boot soles readable. Ordinary fights use about 54% of the panel height for the visible character. Scale the entire lane back for larger enemies, keeping feet anchored to the paving. Use nearest-neighbour enlargement at every viewport.

Only the equipment rack and loading fallback use the flat portrait in `src/watch/rig.ts`. The idle and moving character in `src/watch/animation/actor.ts` uses the same atlas, equipment offsets and evolution palettes. Keep headwear, coat, shield, class and bloodline independently selectable. Paint tools with a dark plum contour, shaded ash, bound leather, warm brass fittings and a bright leading edge. Keep the shape recognisable at the lowest grade. Higher grades change fittings, pommels and the profile of the pick and hammer. Show the same implement in Gear as in the work scene.

### Motion and timing

Author the hand and ankle targets in painted coordinates. The pelvis rests at (260, 640) and the ground is at y = 830. The elbow and knee solver in `animation/poses.ts` joins the targets. The scarf trails the shoulders. Pin the grip to the hand during the wind-up, contact and recovery. Register the work surface to the tool at impact. The canvas samples the pose down before scaling to the stage.

| Action | Motion | Contact cue |
| --- | --- | --- |
| Travel | 16 frames over one second on entry | Alternate planted boots and swing the opposite arm |
| Mining | Raise the two-handed pick, sink at the knees and pull free | Copper and sparks on frame 18 of 32, counting from zero |
| Woodcutting | Draw back and chop twice | Chips over the block |
| Fishing | Cast, wait, then reel in | Splash at the float |
| Smithing | Two taps and a heavier blow | Sparks on the anvil |
| Cooking | Slide, toss and catch | Food arcs above the pan |
| Alchemy | Swirl, inspect and tip the flask | Green droplets |
| Runecrafting | Set the chisel and cut three strokes | Violet sparks on the stone |
| Warden | Brace, step into the bash and recover | A short shield ripple crosses the gap. Keep both actor anchors fixed |
| Ranger | Wind up, throw the equipped shield and catch it | Show exactly one shield. Detach it on frame 10 and return it on frame 33 |
| Mystic | Plant both boots and lift the shield | Centre the gathering light on the shield and send the spell to its recipient |

The basic attack sets the silhouette, timing and pixel density for standard skills in that class. Reserve bespoke movement for ultimates, class advancements and legendary equipment. Reuse one of three movement presets in `src/watch/motion.ts` for the bash, throw or raised shield. Keep the character on its 64-pixel grid. Keep text at interface resolution. Never blur the actor or scale the whole sprite to signal a cast.

Use `src/watch/animation/effects.ts` for the six shared impact shapes. A wave signals a strike, radiating shards a heavy hit, a shield outline a block, stars a stagger, rising sparks recovery and crossing cuts a double hit. The Warden uses amber, the Ranger jade and the Mystic violet. Draw at integer pixel coordinates in the same scale as the goblin. Reserve the brightest colour for contact. Standard impacts land on frames 24, 21 and 25 respectively, counting from zero. Damage labels appear near contact.

The shield flight and spell layer in `src/watch/animation/channel.ts` uses the live panel dimensions to follow the hand and the target, including flying foes. Only the manual guard animation brings the enemy forward. Keep the same canvas through attack recovery and idle. Edit `src/watch/motion.ts` for timing, limb offsets and impact beats. A work loop lasts one two-second activity tick. Reopening a menu resumes the current phase. Walking and combat play once. Reduced motion keeps work tools visible in a static pose and skips movement. The simulation owns damage, rewards and progress, including offline gains. Rendering never advances the save.

### Verification

Run `npm test` and `npm run playtest`. After building, run `npm run playtest:motion` to sample all 28 actions, the walking transition, class effect layer and reduced motion. Set `PLAYTEST_CHROME` to a local Chromium executable if needed. Use `motion-study.html` on the development server to step through the three original reference loops. Review the actual panel with a small enemy and a tall boss, then switch tools and outfits in Gear.

The campaign tests simulate all three classes with staged gear and retries. The browser playthrough starts from empty storage, advances the clock, rescues both characters, reloads in combat, advances a class and checks the trade, tool and inventory loop at four viewport sizes.
