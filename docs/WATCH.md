# Goblins!

Goblins! is the primary game. Guild Street remains a separate prototype and visual reference. The tin shield belongs to the starting Warden. As the goblin grows, each identity gains its own silhouette, equipment and movement.

## The experiment

You seem to be the only goblin in your tribe who thinks ahead. You leave to find out if goblins can make a better living in Kesh. The first experiment is paid work on the last shift. The Copper Kettle gives you a foothold, the empty space underneath gives the tribe a home, and the rescue contracts give the guild a reason to trust you. Keep the humour in what goblins actually do. One scout thinks of a ladder. Two more turn up to be the ladder.

## Rhythm

One activity advances every two seconds for up to eight hours away. A story choice freezes the activity. Defeat resets the opponent and spends four turns (eight seconds) recovering to full health. Den orders can run during recovery. A third consecutive defeat on the same stage sends the goblin to the nearest earlier patrol, skipping bosses. Wet stairs always retries. A win or a change of stage clears the streak. Green numbers report actual HP restored, including victory healing, separately from incoming damage. The player can also choose a cleared stage on the map. Optional advance moves on at the moment a stage clears and stops before each boss.

## The descent through Kesh

Keep the 20 floors in campaign order. The map groups them into six chapters for the existing badges, trade gates and evolution unlocks. Clearing The Wet Stairs unlocks Fen. Defeating the Cellar King opens Saff’s rescue. Pip keeps the rope and Saff returns to the inn. The last fight frees Mother of Rue and opens the sluice. The Way Hall is reserved for later.

| Dungeon | Chapter | Floors | Final opponent | Preparation |
| --- | --- | --- | --- | --- |
| Drowned Cellars | Drowned Cellars | 1–5 | Cellar King | Learn the third-turn surge. Rescue Fen and display the Bilge fang. |
| Drowned Cellars | Understreet | 6–8 | Gate warden | Plating absorbs three damage from ordinary hits. Skills bypass it. |
| Sunken Chapel | Sunken Chapel | 9–11 | Candle wisp | Brace or evade the surge to stop tide healing. |
| Sunken Chapel | Bell Tower | 12–14 | Drowned Abbess | Silence removes a charge. Bring protection or evade the surge. |
| Poison Gardens | Poison Gardens | 15–17 | Wicker porter | Scorch burns through part of the armour bonus. |
| Poison Gardens | The Orchard | 18–20 | Mother of Rue | A tonic blocks venom damage during surges. |

The floor names and notes come from `src/data/dungeon.ts`. Pick one enemy from the original wave roster in `src/data/monsters.ts` for each solo fight. The campaign tests check those pairings. Use the cellar, gate and chapel strips in depths.webp, then the greenhouse, pools and root wheel in gardens.webp. Keep profession backdrops for work. Atlas cells 13–15 are combat effects. The left health bar names the active identity and the right names the opponent.

### Enemy intent and Brace

Adventure shows the enemy’s next attack above its health bar. Resolve the next beat on a copy of the save to preview damage after armour, wards, skill blocks and evasion. A finishing blow prevents retaliation. Keep Brace beside the forecast and show the projected damage with and without it on heavy attacks. The live skill bar opens the active branch’s queue.

Every third enemy turn is heavy. From the mimic on floor four, the first heavy attack of each attempt has a named burst until the first win on that floor. The extra damage bypasses armour and scales by chapter from 6 to 11 for monsters and 8 to 18 for bosses. Brace blocks 15 on the next exchange and cancels this burst. Wards and evasion also counter it. Recurring surges retain their usual elemental rules. Cleared routes and offline play follow the same combat rules as live play.

Version 3 maps existing saves by chapter. Players who cleared the former second stage retain the equivalent Drowned Stacks clear and the added early floors. Partial progress goes toward the Slime Vaults and Smuggler Traps. Reward claims, class choices, work orders and inventory stay intact.

Boss repeat rewards fall to 35%. Level gains taper above the local training range and gold falls with repeat clears. A level 1 Warden left on Wet stairs should reach about level 10 in eight hours. Profession stock starts at 500 of each item and capacity rises by 500 per tool rank. Older inventories are kept, including stock that exceeds new caps.

## Hero · Goblindom

The goblin at the centre can join the guild or follow four distinct traditions. The Kin share a watch, the Hobs grow into the gate crews, the Wild adapt to the Gardens and the Crown rally volunteers. An entire formation takes one slot, shares one health pool and resolves one combat beat.

On screens up to 850 CSS pixels wide and devices with a coarse primary pointer, Hero opens Paths. Show Guild, Kin, Hobs, Wild and Crown as five illustrated rows with their progression and unlock status. A separate Resonances list pairs both required masteries. Each detail links to its related paths, the active build and All paths. Browsing never spends XP or changes the active build. Use the same progression data, actions and unlock checks on every screen.

On larger screens with a fine pointer, use the full play area for the web. Keep five branch shortcuts above the map and a named parent link in the inspector. Clicking a shortcut centres the branch at reading scale. Use stepped connectors, hard pixel corners and warm gold for the selected route. Preserve proper text and button labels at interface resolution. Centre returns to Goblin. The current identity button jumps to the equipped node. Pan by dragging, pressing an arrow button or using the keyboard. Inspecting a node never changes the active build. A dashed route is locked. Follow named links in the detail panel for an alternative to panning. The simulation continues while browsing. Place details below the web on phones and beside it on desktop.

### Adventurer

Train any base class. The guild trial requires class level 5 and completion of floor 2, Slime Vaults. Both paths keep their own XP, and switching removes any skill that requires the former path. Each base class at level 10 adds one power across the roster. Each equipped advancement earns XP alongside its base. A trained class can return to its base identity from the class node.

| Class | Resource bonus | Paths |
| --- | --- | --- |
| Warden | Brace for extra Guard | Bulwark blocks and retaliates. Vanguard adds attack power. |
| Ranger | Extra Focus every sixth hit | Pathfinder dodges surges. Falconer adds damage and gold. |
| Mystic | Extra Mana on a surge | Oracle heals on casts. Invoker strengthens bursts. |

Equip one to three class skills and up to two class passives. Each move spends the indicated number of charges.

### Bloodlines and goblin branches

The first four chapters unlock Ironhide, Mosskin, Emberblood and Moonmarked. Bloodlines carry across all branches. Skin palettes distinguish them. The original green goblin always remains available.

Floor clears open the goblin branches. First entry seeds shared goblin XP from the strongest class so an evolved goblin can keep playing the current floor. Each victory grants the same XP to the shared level and the current identity’s separate mastery. A fifth hit earns bonus charge. Each identity has one automatic passive and a saved rotation of its own skill and any earlier moves from that branch, including Pocket sand. The Skills page can reorder or toggle moves but must retain at least one.

| Branch | Clear floors | Evolution order | Signature moves |
| --- | --- | --- | --- |
| Kin | 2, 8, 17 | Goblin Stack → Goblin Swarm → Goblintide | High drop, Scramble, Rolling tide |
| Hobs | 5, 11, 17 | Hobgoblin → Big Hob → Fomirelin | Gate stance, Belly brace, Pillar breaker |
| Wild | 8, 17 | Bugbear → Thornback | Bear hug, Rue balm |
| Crown | 14, 20 | Goblin Lord → Goblin King | Goblin toss, Goblin volley |

### Resonance

Each resonance is a leaf of its primary branch. Selection lights both routes and offers jumps to the two requirements. Never draw a permanent cross-web connection. Only one resonance can be equipped. Switching away from its primary identity suspends the effect. Returning restores it unless the player equipped another.

| Resonance | Primary mastery Lv 5 | Second requirement | Effect |
| --- | --- | --- | --- |
| Goblin Coven | Goblintide | Mystic Lv 10 | Heal 4 per cast |
| Living Fortress | Fomirelin | Warden Lv 10 | Gain 3 armour |
| Horde Commander | Goblin King | Ranger Lv 10 | Add 8 damage per volunteer |
| Moonclaw | Bugbear | Mystic Lv 10 | Bear hug heals 6 more |
| Siege Tower | Goblin Stack | Big Hob mastery Lv 5 | High drop blocks 12 |

The version 3 save uses additive defaults. Keep the original body IDs 0–4 and the bloodline palette in `form`. Class loadouts, advancement XP and inventory survive migration. The old dual class field grants no combat bonuses. Switching to an evolution pauses class and path training.

Each two-second combat beat resolves one auto or one queued skill. Autos add charge. A full meter at the start of a beat spends that beat on the skill, including its power scaling. The skill adds no auto charge or on-hit triggers. For example, Shield echo normally follows three Warden autos on beat four. Bonus charge and Silence can change the count.

The global queue repeats in slot order across all classes. Each class remembers its own three skill choices. The optional fourth slot adds Pocket sand. Empty slots are skipped. Move a skill up with its arrow to reorder the shared slots. Editing the order resets charge and starts the sequence again. The highlighted row shows the next cast. Adventurers use their class resource. Other branches spend charge. Pausing, offline progress and reloading use the same queue. Rescue choices remain manual.

## Den, Hoard and the bag

Under the Kettle has one hearth and seven working rooms. The hearth shows the current hero or formation. Every job and tool preview uses a small goblin in a patched loincloth, the room’s equipped tool and its own work loop. Visiting a room previews it. Starting a job replaces patrol or the previous order. One successful cycle grants one HP to the hero, up to the normal maximum. The four-turn defeat recovery takes precedence. The player can visit the hearth during work and resume combat when ready.

| Room | Crew | Tool |
| --- | --- | --- |
| Copper Cut | Mining | Pick |
| Root Yard | Woodcutting | Axe |
| Pool | Fishing | Rod |
| Foundry | Smithing | Hammer |
| Kitchen | Cooking | Pan |
| Still | Alchemy | Flask |
| Scriptorium | Runecrafting | Chisel |

The first expansion costs six Copper and six Oak. The second costs 24 of each. Use Quay materials. Finish or stop work before building so ingredients remain available for the order. Each expansion adds 250 capacity at every site and 20% of base profession XP per cycle. Each extra crate in the workshop corresponds to one expansion. Hang the room’s pennant over the hearth after the first and add a gold hem after the second.


### Workers and hearths

The crew has a separate rig in `animation/worker.ts`. Keep the notched ear, brass hoop, single tusk, cloth patch and splayed toes legible. Knees and elbows bend against the existing ankle and tool targets. Reuse the professional tools and room props. Never load a hero sheet to draw the worker.

The 2 × 4 atlas in `public/kesh/hearths.webp` follows the same painted pixel scale as combat. The Warden checks the shield in the watch room. The Ranger tends a bow in the fletching room. The Mystic floats a book in the library. Their advanced paths inherit the rooms. Kin doze in the bunks, Hobs lean towards stew, Bugbears nap in the moss den, royalty toss a coin in the throne room and petals drift through Thornback’s grotto. Keep the forty-frame idle phase continuous across work ticks. Reduced motion holds a single pose.

### The tribe’s Hoard

The tribe believes that a treasure belongs to every goblin who knows where it is buried. A unique find permanently empowers every branch. Fen’s torch and Saff’s collar join as permanent rescue gifts. Both add 6 HP and 1 power each. The torch adds 1 armour. Trail, Reed and Gilt are appearance choices under Hero → Bloodline.

One collectible belongs to each campaign floor. Use the victories on that floor as the source of truth, including offline wins. The floor’s clear requirement plus the extra wins in `hoard.ts` gives the guaranteed discovery threshold. A hunt keeps automatic travel on that floor until discovery. Never auto-enter a boss fight. The five branch filters are Guild, Kin, Hobs, Wild and Crown. Guild includes all classes and paths. A player can collect a treasure on any branch.

The Shrine has one Claw, one Shell and one Spark shelf. Displaying a new treasure replaces the one on its shelf. A display bonus applies only to the matching branch. Two matching treasures grant an extra charge every fifth auto. Three also heal 4 HP on every cast. Switching branches preserves the display. Show the replacement, active branch and synergy before a swap. Every branch has at least one choice per shelf. Reinforcements and runes benefit the whole tribe even on empty shelves. Claw adds power, Shell improves defence and Spark increases gold and skill damage.

### Orders

Select a site, trade and quantity. Make expands the recipe into an ordered list of gathering and processing cycles, crediting existing stock before ordering more. The plan guarantees at least the requested quantity when stock space allows. Tool yield and mastery can produce surplus. One order runs at a time. Replacing, cancelling or leaving the activity retains all completed output. The continuous mode uses available materials and stops on depletion or capacity.

During an order the Now strip shows the active profession, tool and remaining cycles. The recipe controls below it can describe a different step. The active job determines the work scene, including during a queued order. The Hoard tool preview uses that same scene. Mining, woodcutting, fishing and runecrafting use the four strips in trades.png. Smithing, cooking and alchemy use the forge, hearth and laboratory in workshops.webp.

The quay, works, chapel and gardens each have a separate inventory. Cooking feeds combat XP and recovery. Alchemy protects against surges. Smithing supplies tools and slot reinforcement. Runecrafting supplies slot inscriptions. The bag in Guild links back to each trade.

The Den displays the equipped work tool. Change opens that profession in Hoard, where the player can forge, equip or return to the same trade. Each profession remembers its own tool. Den tools are independent of the Shrine.

## Dungeon panel and movement

Use Guild Street’s painted atlas strips and measured enemy gutters. Keep text off the painted lane. Place feet on the front paving with open space between actors. The stage contracts in management tabs. Avoid camera distortion and foreground blur.

### Character and equipment

Use the painted goblin in `public/kesh/watch.png` at a density of 64 pixels per character cell. Keep the ear tips, eyes, scarf and boot soles readable. Ordinary fights use about 54% of the panel height for the visible character. Scale the entire lane back for larger enemies, keeping feet anchored to the paving. Use nearest-neighbour enlargement at every viewport.

The active rig loads independently from the other branches. The versioned client embeds WebP copies from src/watch/sheets. Keep their dimensions identical to the public PNG originals, which serve as fallbacks. When changing art, refresh both files and run npm run playtest:loading after building. A failed load offers a retry without touching the save. The idle and moving character in `src/watch/animation/actor.ts` uses the same atlas, equipment offsets and evolution palettes. The three new sheets use rigged brow bands, coat clasps and implement details to preserve their painted silhouettes. Paint tools with a dark plum contour, shaded ash, bound leather, warm brass fittings and a bright leading edge. Keep the shape recognisable at the lowest grade. Higher grades change fittings, pommels and the profile of the pick and hammer. Show the same implement in Den tools as in the work scene.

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
| Ranger | Draw the bow, loose and recover | Follow the arrow. Falconer sends a bird instead |
| Mystic | Plant both boots and raise the staff | Anchor the spell to the focus |
| Kin | Stack crouches, tips and regains its footing. Swarm leaps in a fan. Tide runs in waves | Solve the fall from the sole to the enemy’s height and distance |
| Crown | Lord tosses a volunteer. King extends the sceptre to order a charge | The volley sends two runners along the paving |
| Hobs | Step and thrust, belly bounce, then a two-handed slam | Spear trail, expanding ring, stone pillars |
| Wild | Bugbear pounces. Thornback plants its feet | Claw cuts and climbing briars |
| Guild paths | Bulwark winds up, Vanguard lunges, Pathfinder crouches, Falconer signals, Oracle rises and Invoker drives forward | Hammer arc, spear, arrow fan, hawk, halo and lightning |

The basic attack sets the silhouette, timing and pixel density for standard skills in that class. Reserve bespoke movement for ultimates, class advancements and legendary equipment. Build on the three timing families in `src/watch/motion.ts`. Apply individual action poses in `animation/identity.ts`. Keep the character on its 64-pixel grid. Keep text at interface resolution. Never blur the actor or scale the whole sprite to signal a cast.

Use `src/watch/animation/effects.ts` for the six shared impact shapes. A wave signals a strike, radiating shards a heavy hit, a shield outline a block, stars a stagger, rising sparks recovery and crossing cuts a double hit. The Warden uses amber, the Ranger jade and the Mystic violet. Draw at integer pixel coordinates in the same scale as the goblin. Reserve the brightest colour for contact. Standard impacts land on frames 24, 21 and 25 respectively, counting from zero. Damage labels appear near contact.

The projectile and spell layer in `src/watch/animation/channel.ts` uses the live panel dimensions to follow the hand and the target, including flying foes. Only the manual guard animation brings the enemy forward. Keep the same canvas through attack recovery and idle. Edit `src/watch/motion.ts` for timing, limb offsets and impact beats. A work loop lasts one two-second activity tick. Reopening a menu resumes the current phase. Walking and combat play once. Reduced motion keeps work tools visible in a static pose and skips movement. The simulation owns damage, rewards and progress, including offline gains. Rendering never advances the save.

### Touch and scrolling

On touch screens, keep the bottom bar fixed inside the viewport safe area at every width. Above 850 CSS pixels both columns share one page scroll. Only desktop uses an independently scrolling menu. Preserve the reader’s position across combat updates and Den room selections. Let the simulation and saving continue through touches and momentum scrolling. Defer automatic changes to controls until the gesture settles. Lock horizontal page movement on mobile. Paths uses vertical scrolling and taps only. Keep pinch zoom available. Use brightness for press feedback so buttons stay under the finger.

### Verification

Every change goes through `npm run playtest` before publishing. It includes Chromium touch gestures at 320, 390 and 430 CSS pixels, plus rotation and resizing through 844, 932 and 1114 pixels. Check diagonal swipes on Paths, horizontal lock on every tab, evolution and Resonance navigation, a Den tap held through a simulation tick, long menus, fixed navigation and every tab’s width. Extend `scripts/playtest-touch.mjs` for new gesture surfaces.

Run `node scripts/playtest-hearths.mjs` after building to check all eight loops and Shrine swaps. Run `npm test` and `npm run playtest`. After building, run `npm run playtest:motion` to sample all 28 actions, the walking transition, class effect layer and reduced motion. Set `PLAYTEST_CHROME` to a local Chromium executable if needed. Use `motion-study.html` on the development server to step through the three original reference loops. Review the actual panel with a small enemy and a tall boss, then switch tools in Hoard and outfits in Bloodline.

The campaign tests simulate all three classes with staged Shrine upgrades and retries. The browser playthrough starts from empty storage, advances the clock, rescues both characters, reloads in combat, advances a class and checks the trade, tool and inventory loop at four viewport sizes.


## Art and rig checks

`kin-bands.png` contains three complete group compositions, the two royals and their volunteer. Each has its own silhouette. Cut riders, runners and the pennant individually. The other goblin branches and the running helper use `kin-forms.png`. The six guild paths use `kin-paths.png` in class order. The second row begins at y 476 to preserve the falcon and staff tips. Keep these crop bounds and hinges together in `animation/formation.ts`. The guild paths use artwork IDs 11–16 only in the renderer.

Run `npm run playtest:rigs` for 19 identities across ten actions. Add `RIG_FRAMES=/tmp/frames` to capture a comparison reel. After building, run `npm run playtest:web` for navigation, mastery, queue and switching checks. The campaign tests also take each goblin branch to the final floor using staged Shrine upgrades.
