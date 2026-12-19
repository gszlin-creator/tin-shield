# Goblins! · The growing Codex

Goblins! is the main game. The Chief arrives in Kesh on the day the town crier announces a newly discovered dungeon beneath the city. Adventurers flock to the inns. The Chief takes the only free room, a cellar under the Copper Kettle. The first page must make sense with one goblin, one stolen tarp and an implausibly confident grin. A player returning after founding a horde should still recognise that hillside.

## Geography and future chapters

[Kesh](KESH.md) is a human-run border city on the central continent, a crossroads beside the plains where the Chief grew up. Outsiders largely classify goblins as pests or monsters. Let players encounter goblin customs early and see the city struggle to recognise them. Its dungeon connects the Drowned Cellars, Sunken Chapel and Poison Gardens. The Den is the tribe’s home beneath the inn. Keep its rooms separate from the dungeon’s floors. The Crown of Kesh is a local milestone. Rue’s shipping chart and the docks point to other cities and continents. Future journeys should extend the map through named roads and ports with a clear way home. Start each destination on a new chapter with its own local route and numbering. Preserve Kesh, its galleries and its Chronicle when travelling. The Brackenreach atlas now opens Kesh, the plains, the Cragkin court, Highrook, Khazdrum, Stillwake, Saltwick and the first landing on Veyra. [The quay](RIVER.md) extends its river to the outer light. Present it as a side passage from the pool. Retain the five main banners and the positions of existing rooms. The shore belongs beside the lift. Reuse the same bridge and river direction at all five stages.

Show the manifest before dispatch. If food and crew are both short, help the player feed the tribe first. Releasing fighters and dispatching them are separate taps. Crew, cargo, journey time and payout stay fixed at departure. A letter requires a preview and an explicit seal. Personal choices should leave a trace in daily work and a line in the Chief’s book.

A Drill yard preview is a proposed line. Show changes before committing them. Recall may spend free slots and must leave workers, sailors and patients alone. After a loss, report the actual exchange and offer options. Keep extended recovery optional.

## Make growth visible

- Keep one landscape. The road, settlement, hearth, Hoard and record of the tribe belong on the same parchment. The five painted banners move between views. A labelled midnight lapis Warren plan button under the chapter title opens a working cutaway with the ridge above it. Show the current delegation, permanent landmarks and their supporting rooms. Every named gallery is a destination. The chapter heading folds it back up.
- Let the player determine the shape of the hill. Append new galleries in excavation order. Keep existing sites in place when a worker leaves or a room improves. A sketch can suggest the next project. Leave distant possibilities off the page until relevant.
- Treat the hearth as the anchor. Work down from it along one lift. The fishing pool reaches the underground water. Timber, stores and workers arrive by the shaft. Keep the expedition route outside the warren. A new region extends the road, a new room extends the shaft.
- Each setting has five named states. Begin with improvised materials and room to grow. Add working equipment, permanent fixtures, then evidence of trade and civic life. Change the actual output alongside the silhouette. Keep the same floor line, light source and recognisable equipment. Give each stage its own painting. A worker or movable prop alone cannot communicate a building upgrade. Keep the room banner, gallery, door and comparison in sync.
- Write from the Chief’s point of view. Earn a leaf through a concrete decision or discovery. Include a detail that could only happen here. Let the narrator take a ridiculous logistical problem seriously. Bring small objects and named goblins back later. A dry sock can become a constitutional right. Keep instructions, costs and battle forecasts literal.

## Illustration and motion

Use [the Chief](art/codex-chief.png) and [the Den](art/codex-den.png) together. See [Codex art direction](CODEX-ART.md) for pose checks. Give small goblins the same irregular brown ink, tapered ears, small dark eyes, green washes and absurd confidence. Patch clothes, fray ropes, smoke the beams and allow pigment to pool in creases. Keep the rich lapis and gold hierarchy of the manuscript. Avoid clean matching uniforms and scattered decorative stars. Save broad ornamental lettering for titles. Use readable serif numerals on quiet paper.

Use Living for held vignettes, flicker, steam and ripples. Choose Painted for repeatable whole-body worker and marching poses. Use Hybrid for the Chief, orders and impacts, adding brief ink marks and accents on the action beat. Preserve joint lengths and contact points. A paused frame should stand alone as an illustration. Stop productive gestures on shortages. Reduced motion keeps the same information in stills.

Use representative ranks behind the Chief and keep the foe in its own lane. Show exact counts in text. The simulation advances every two seconds independently of the art. The main painting targets twelve steps per second and visible cutaway rooms about six. Share atlases and avoid a render loop per goblin.

## Adding a gallery

1. Keep existing array positions stable in src/horde/tribe.ts. Define the site, its five names, access, effect and cost. Update restore defaults and any job or building index ranges. Old saves without an excavation log infer a plausible order from their remaining evidence.
2. In src/horde/scene.ts register painted layers for the full scene and the narrow gallery. Check first and last stages next to the preceding room. Keep the shaft clear. Test a dormant site.
3. Wire the room and return destination in src/horde/main.ts. Give the finished room a unique leaf in src/horde/chronicle.ts. Names identify saved leaves, so migrate renamed entries. For campaign additions check campaign.ts, creature art, Hoard art, route and the matching floor note together.
4. Extend the simulation and browser assertions. Recheck the offline packer when introducing new asset paths.

## Reading the page

Keep the mobile dock on a single strip of parchment with fine ink dividers. Midnight lapis marks the current destination, local tab and selected choices. Deep vermilion marks primary actions. Set both in cream with a fine shadow. Use red headings with a narrow ruled margin for new sections and blue text with an arrow for links. Leave passive rows on paper. Blend pigment grain into health tracks and selected controls. Retain text, numbers, focus and selected states independently of colour.

Place the Captain at the head of a grounded crowd. Share role indices between portraits, the Kin Hall and both pose sheets. Allow big bodies to rise above the back rank. Reduce the number of representatives before shrinking a bugbear to raider size. Check idle, contact and recovery with mixed roles and with a single recruit.

The five destinations are Adventure for fights and routes, Tribe for people and assignments, Den for rooms and production, Hoard for treasure, and Council for the Desk, Society, Trade and Research. The gold counter goes directly to Research. The leaf count and margin note open Chronicle. A gear in the header opens Settings. Keep reset behind confirmation. The current tab follows the activity, including Council for river trade. A shortcut should offer a labelled return to the originating page and reading position. A deliberate dock selection starts a new journey. Return restores the view, never an old inventory, combat state or unsigned choice.

Keep Industry, Military and Kin lab visible together. Each branch shows learned count, affordability, prerequisites and the two routes side by side even on a narrow phone. A Chronicle link must return to the right study. Tie new experiments to people, local finds or working rooms in Kesh. Keep the marching count, upcoming boss and active order together. A forecast must compare the same encounter, preserve the save and leave combat warnings available before research.

In Build, separate capacity, new construction and room upgrades. Keep a completion link where the player tapped until they leave the page. Preview the entire present and proposed rooms with the live room renderer at a fixed time. Check that the architecture still reads at 96 × 32 pixels. Use stage names, benefit and material counts as well as pictures. A locked project should state its floor requirement. A preview never changes a save.

Keep **Warren plan** painted in royal blue directly under the current chapter title. The entire title and paint are one tap target. Keep the paint at least 130 × 33 CSS pixels on the smallest phone. Check that Tactics stays clear of the dock at 320 × 568.

## Live decisions

Give the patrol leader first say before a frontier boss. Let the player ask each recruited hero in turn without changing duty. Describe a risk the player can act on and the cost of acting. Leave the outcome open. Use neutral ink and gold rules for these reports. Reserve the red wash for committing to the challenge.

Show per-unit slot costs at Kin Hall, Warband and Intake. Use occupied slots for reinforcement targets and fighters for formation unlocks. Show both counts together in the Warband. Keep plus unavailable until a whole unit fits.

Show Brace and Counter only when a heavy attack threatens the party. Keep the countdown and both predicted outcomes together. Accept an early choice, replacement or cancellation throughout that warning. Leave routine attacks and fallback healing automatic. Keep the three-turn forecast and standing tactic behind Tactics on touch and desktop. The first forecast column is the next exchange. Distinguish threats, finishes and recovery with words as well as colour. Generate the forecast by advancing a copy through the real simulation, including the production step. Never spend supplies to render a preview.

Keep the manual assignment screens usable independently. Automation belongs under Tribe → Intake. Show the resulting free and marching counts before filling jobs. Keep Auto jobs independent of the food-spending Auto welcome switch. A hazard should take the player directly to its counter. Put each rematch on the expedition map with the rule, one-time prize and unlock condition visible before acceptance.

## Touch and release checks

Use one vertical document on phones, including wide touchscreens. Keep horizontal movement inside the painting. Preserve pinch zoom, safe areas, the fixed dock and space below the last control. Restrict split scrolling to wide fine-pointer layouts. Preserve live controls, focus and scroll anchors through game ticks. Wait for the final touch to lift and momentum scrolling to settle before refreshing. Native panning can cancel a pointer before the touch ends. Keep combat orders visible above the dock at 320 × 568. Preserve reading position on updates. Verify swipes beginning on controls, long lists, changing room, returning to a chapter, reduced motion and storage reloads.

Follow [the release routine](../README.md). The fresh campaign test makes decisions every ten seconds and measures reachability. The browser warren test seeds late resources to inspect all 55 existing setting states, links and 52 original leaves. Also exercise the Kin Hall, standards, all three landmark purchases, crafting, display and a pinned patrol on a small phone and desktop. Repeat with a small phone, wide touch viewport and desktop. Measure callback timing separately from the painted cadence. Emulation cannot establish battery drain, real touch feel or sustained performance on a physical phone.

The [earlier project archive](https://github.com/gszlin-creator/tin-shield/tree/1235e86/docs) preserves the prototype lore, art and balance sheets for reference.

## Decisions across pages

Follow the [interface research notes](UI-RESEARCH.md). Keep the current project within the scrolling page, below urgent battle orders. Use tabular figures for comparisons and a signed change so colour is optional. A supply should lead to the place where a player can change its production. Show the outcome of a combat order before committing, with arithmetic available in the expanded forecast.

## A council at the inn

Use [the Fireside Council](FIRESIDE.md) as the pattern for named people. Introduce a friend through something the player has done. Give them a reason to care about a particular job, a line of dialogue that changes as the world changes and a visible effect on the work. Preserve mass assignment for everyone else.

Offer two reversible choices side by side for the posts. Every action that displaces someone names them. Keep story decisions in the ordinary page flow, with a readable preview, an explicit commitment and an exit. The Chronicle should lead back to the people involved. Test touch on a screen tall enough for the entire page and one where the invitation would otherwise be beneath the dock.

## The Chief’s Desk

The Chief keeps a board across two barrels under the Copper Kettle. A sprawling settlement earns more paperwork. Open the Desk directly from Council. Keep shortcuts on the open Warren plan and Den rooms. It shares the hearth illustration, chapter navigation and five-tab dock. Use ink headings, thin double rules, soft washes, hero portraits and small marginal notes. The active page takes the royal-blue brushstroke. Reserve red ink and a warning mark for exceptional combat threats. Preserve the actual signature, clock and both responses.

Today gathers petitions, the last receipt, the next yard requirement, ready buyers, post, staffing gaps, projected stores, current objective, missing studies and hero requests. Route each entry to the screen where the player can act. Show the tracked project once, above the Desk. Keep the active voyage separate from the editable plan. Long lists of post share one entry. This is a normal page in the existing scroll surface. No horizontal gestures, independent card scrolling or timed popups. On narrow displays, picking a port brings its manifest into view.

### Customs under the Kettle

A dispute should come from the growing settlement. At six residents someone has to sleep at the damp end. At 21 the night shift wants illumination. At 151 the innkeeper wants his table back. Present the earliest unanswered complaint, let the player preview either ruling, then require a separate signature. A signed custom and its consequence stay in Society and the Chronicle. An unanswered complaint costs nothing. New customs need two distinct mechanical outcomes, a voiced aftermath for each, and a stable name for the history.

The first four bunkhouse expansions allow four furnishings. Each furnishing or hearth improvement supplies one comfort. Two comfort give one morale, capped at three. Hunger suspends morale. Every supper, each staffed raw industry gets its morale in extra goods. Two morale also attracts another recruit on ordinary boss wins. A Work song or Open house spends 20 Stew and 300 gold at 21 residents. Both grant one morale for 60 beats. Choose five extra goods per staffed raw industry each supper or two additional recruits per boss. Holidays run through offline time, never stack and never repeat themselves.

Drill notes explain a tradeoff and lead to an unlearned study. Pair marching hobs and bugbears one to one. Recompute guard on refits, injury and recovery. Scouts can identify a missing defence such as Pollen trials and discuss the cost of Tonic. Never simulate the fight for a scouting verdict.


## Teaching at the point of discovery

Pip’s field notes are brief, optional and tied to actual events. Each describes a choice, its effect on another system and where to try it. Put one on patrol below live orders and hide it while the player reads Tactics. Keep unlocked notes in Settings even when tips are off. Start tips on for fresh saves and off for returning tribes. Never obscure the fight or advance a tutorial by spending resources. Show rank progress, staffing and signed choices with labels or marks as well as paint.

## Painting a crowd

The original painted pose and two additional dye palettes give each of eight roles three looks. Preserve the outlines and paper highlights. Cache variants by pose and dye at panel resolution. Stagger movement within one shared beat. Keep support behind the front line and a clear silhouette around the Chief. Deep ranks are representatives of real assignments. The counts and stats are authoritative. Vary the sitting poses, neighbours, facing and gesture timing at the hearth.

## Tribe’s reach

The current map is a schematic of the warren and its connections on the central continent. It pulls back from Warren to Kesh to World. The blue footprint grows with galleries and improvements to the home. Gold flecks count residents at close range. Each explored dungeon floor extends a dotted route. Only a visit adds a gold port marker. Population alone never transfers a city. The separate painted Brackenreach chart reads saved treaties, alliances and victories. Only victory in an invasion colours a city blue.

## City and expedition pages

Adventure has two scales of map. Floors returns to the original idle routes. World map opens a fixed illustrated chart with tap targets at least 44 CSS pixels high. Use fixed compositions for the chart, settlement and encounter. A phone map gets the space otherwise used by the landscape. On short phones the battle controls take precedence over the chapter heading. A city’s own image should work as an establishing view without text. Its encounter plate needs a clear strip of ground. Use hand-inked silhouettes and sparse pose changes. Keep the number of figures bounded independently of the roster count.

Use Explore and Relations everywhere. Add School only in a teaching city. Keep a named route back to the continent and a free route home. Give each new decision a short, dismissible Pip note and an explicit way to reopen it. Forecast an order on the button. Use a second tap to confirm permanent political choices. Separate optional story, policy and field orders from automatic patrol. Never advance field combat during offline catch-up.

New art lives in src/horde/plates. Towns and caverns use two columns and four rows in place order. Visitors use four by four cells. Bestiary uses four by three. The three-by-two hearth, taught and seized sheets put the active pose directly under the resting pose. Keep the map labels and their territory colours outside the painted image.

## Map and battle direction for later chapters

The following describes a future district-level camera and deeper settlement management. The first release implements fixed chart, city and battle pages. See the [combat review](COMBAT-REVIEW.md) before changing the roster or adding further battle scales.

Start at the Copper Kettle and the stairs below it. A recovered survey opens the city map of Kesh. River letters and scouts gradually sketch the surrounding country on the same sheet. Pull back to see known cities, tap a city to read its districts and tap a site to enter it. Give the camera a fixed, hand-composed 2D view for each destination. No pinch, drag, wheel zoom, free panning or inertia in the game map. Keep browser accessibility zoom available. The player chooses a marked destination and the camera glides along the established route to its framing. A labelled Back action retraces the route to the previous composition. Adjacent destinations can use directional signs. Keep the same landmark visible through the move for orientation. Use an immediate cut with reduced motion. Reframe on rotation around the selected destination. Never show a grid of undiscovered cities.

For example, select Kesh on the river chart, then Copper Kettle on the city map, then the cellar stairs in the inn. Back returns to the inn, then Kesh, then the river chart. Each view should be legible while the camera is still. The game can add new cities and paths without changing the framing of an existing destination.

| Scale | First opportunity | Main choice | Lasting result |
| --- | --- | --- | --- |
| Raiding party | Descend into the dungeon beneath Kesh | Who goes and how to answer the next blow | Rescues, treasure and clues |
| Warband | Another tribe disputes the ferry toll | Put ranged troops behind cover or reinforce a flank | Passage, an agreement or a rival |
| Horde invasion | Claim a settlement along a charted route | Commit reserves and decide what the supply line can support | A district or city to govern |

Unlock wider conflicts through evidence and capacity. A letter about the disputed ferry can arrive before the player can field a warband. Keep smaller activities accessible. Use existing heroes, duties, customs, supplies and shrine effects across scales. In a city battle, show fronts, banners and exact counts with a tap for composition. Avoid drawing one sprite per resident. Territorial decisions need a clear preview of the cost of holding ground.

## Terrain and deployments

Every field site presents a problem in the landscape. Attach two short actions to the existing Hold, Flank and Push controls. Give each action a troop affinity and a specialist who can substitute. Every untrained company must still be able to do the work. Keep raid costs in resident slots, including the Chief and any escort. A calling belongs to someone already present.

Before departure show the actual time to finish each task with the selected troops. Let players compare two illustrated files, change one inline, restore the two largest lines with Main army or recall their last types. Keep the navigation, order sequence and verb labels stable across widths. No dragging, timing window or colour-only instruction. On the order itself show current progress → forecast, damage and remaining resolve. Enemy counters and terrain work compete for the same turn. Use the same pure preview calculation for resolution. Recheck a 320 × 568 phone and a wide layout when adding longer names.

Layer translucent moving water, wind or debris on the painted scene. Thin it as the squad works, then remove it. Freeze motion under reduced motion preferences. The text announces the clear independently of the artwork. Keep orders available when the force has enough power to finish but the way is still blocked.

See [field rules](HORDE.md#field-objectives) and [the paired-party audit](COMBAT-REVIEW.md#after-the-field-rebuild).

## Navigating the painted world

The five dock tabs are stable homes. The strip above the chapter names the current activity. Back restores a view and reading position, never resources or an old confirmation. Find opens a page index grouped by home, with task search across all five. Inspect explains the current numbers in place. Use 1–5 for dock homes, slash for search and Escape to close or return. Every keyboard action also has a touch path.

Style expresses what a control does. The illuminated page is the place. A named landmark is an activity. The blue wash means selected, ochre ink marks movement, a strong painted action spends or commits and a red warning identifies a destructive choice. On maps the explicit legend governs political colours. Keep ownership, access, field progress and contact separate. Camera positions are authored per region. Buttons always use screen-sized touch targets independent of map scale.

Pip speaks to the player directly. Give the real verb, object and outcome before a joke. A name from the fiction needs a description the first time it matters. Put lore in the mouths of people with interests of their own. Let humour come from the tribe's material needs, the affection between residents and the absurdity of local institutions. Keep prices, risks and confirmations literal.

### Reference shelf

These are design references, not a checklist of features to reproduce.

| Reference | Principle to adapt |
| --- | --- |
| Persona series, especially Persona 5 | Let composition, type, colour and motion signal intent and make navigation enjoyable. Our vocabulary is ink, paper, heraldry and painted scenery. |
| Crusader Kings III | Follow related explanations while keeping the original screen available. |
| Factorio | Inspect the production math, offer keyboard shortcuts and keep overlays optional. |
| RimWorld | Explain contributions, assignments and priorities beside what the player selected. |
| Oxygen Not Included | Show one layer of a place at a time. |
| Football Manager | Organise large rosters around the questions a manager needs to answer. |
| Against the Storm | Show inputs and dependencies as the player learns a chain. |
| Dwarf Fortress, Steam edition | Preserve simulation depth while clarifying everyday actions. |
| Disco Elysium | Give choices context and reveal relevant modifiers in the conversation. |
| Baldur’s Gate 3 | Make outcomes inspectable and design directly for the input device. |
| Into the Breach | Put the next threat and consequences before the action. |
| Darkest Dungeon | Give locations and roles distinct silhouettes even under pressure. |
| Fire Emblem Fates | Make a unit's job legible within a very large roster. |

### Field combat review

Put changes to task duration in the replacement choice, with the current and new turn counts. Put the lead formation before the commitment. Keep manual team choices intact. Patrol conditions belong to the patrol. During field orders the two bars show resolve and opposition. Label the predicted remaining resolve on each order, account for healing in the breakdown and name the exception when a blocked attack still leaves a terrain cost.

Check a 320 × 568 siege as well as a full-height phone. All three orders and the reserve action should clear the dock on entry. On short phones the field hides the settlement header and duplicate caption during orders. Keep Find and Inspect accessible. Use real button bounds to verify this.

Compare a fresh automatic route with taking the three Kesh raids on unlock. Keep scripted elapsed time separate from active player time. Recheck all two-type parties at each raid finale alongside the single-type audit and campaign tests. A terrain advantage should be legible before departure and measurable in the result.


### Economy and party review

Keep floor completion satisfying, with smaller, predictable repeat wages. Pay the full base bounty on the final required win. Quote the next payout in the treasury from the same calculation as victory, including Crown rounding, flat bonuses and charter. In-flight voyages keep their quoted fares. Use the milestone comparison in [the review log](REVIEW-LOOPS.md) when changing costs, especially when the captain and the next ship compete for gold.

Let the player solve the terrain. Default to roster depth, keep manual picks, and show the headcount for a one-turn task alongside the current duration. Cap only the passive field guard from Shields beyond one third of deployed slots. Leave Hold and patrol guard alone.
