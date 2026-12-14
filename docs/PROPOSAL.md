# Tin Shield
*Working title · Gameplay and UI proposal 01 · [Open the clickable study](study.html)*

> “The guild pays a silver for every lamp you bring back. I asked what they pay for the person holding it.”

You play a goblin who works the last shift in Kesh. When an expedition misses the evening bell, you go down after it. The innkeeper keeps a slate of names by the door. Over the course of the game, the people you bring upstairs fill the empty tables. Some start coming down with you.

## One shift in five to eight minutes

1. **Take a name.** Start on the street outside the inn. Tonight the missing person is Fen, a lamp lighter. The last sighting, a possible reward and your two companions fit on one card. Tap **Go below**. The first trip starts with one friend already beside you.
2. **Follow a sound.** Tap the shield to signal at a fork. Three answering knocks come from the flooded passage. The dry stair has a cache of lamp oil. Show both costs before committing. Taking the stair spends one of three light marks and saves a later trip for oil. The passage costs no light but starts an encounter.
3. **Make space for a friend.** The party handles travel and routine actions. At a meaningful threat, time stops. You see the target, the consequence and what your friend is doing. Choose once and watch it resolve. Aim for two or three such decisions per shift. No reflex check.
4. **Find Fen.** The lamp lighter has used the last of the oil to keep a smaller light burning around the corner. Leave now with Fen, or spend a light mark to investigate the second lamp. At zero light you can still complete the rescue and follow the chalk marks home. Optional detours close.
5. **Come home.** Fen takes a seat by the door and lights the dry stair on future trips. The return card records whom you brought back, what changed and a single next action. Later, visiting the inn reveals who left that second lamp. The evening can end right here.

A defeat sends the group to the last safe landing with the optional haul lost. A rescued person stays safe. Save at each decision and after settlement, including the exact pending choice. Closing the app never advances a threat. Offline time may finish resting at home. Never spend light or choose a route for an absent player.

## Why carry a shield?

The shield is the goblin’s way of speaking. Three knocks mean “I’m here.” The same silhouette identifies the hero throughout the game. Its dents, paint and little keepsakes tell the history of the people you helped.

**Example at the Wet Stairs.** Pip, a Corvi runner, is lifting a latch. A bilge rat will interrupt Pip for 4 HP. The goblin has 12 HP. Blocking for Pip costs the goblin 2 HP after protection and the latch opens. Driving the rat off leaves Pip at 4 of 8 HP and delays the latch by a beat, but clears the way to the oil. Both routes can find Fen. Show those stakes explicitly. A healthier runner may be worth more than extra oil on the next stretch.

Companions take turns automatically in visible order. Pip scouts and opens shortcuts. A second recruit, Nettle, a Mirefolk apothecary, can finish a dressing if you keep the patient safe. Each friend adds one situational interaction and one personal errand. Keep the goblin permanently in front. Two slots behind them are enough.

**Progression.** Start with a familiar Guard, Strike, Aid rhythm. After two rescues, choose one reversible shield keepsake at the inn. A brass bell reveals the reward behind one uncertain detour. A blue ribbon protects a friend once per shift at no HP cost. One equipped keepsake avoids a stat comparison screen. Defer branching classes until playtests show a need for another decision. Avoid parallel crews, buildings, daily budgets and a recruitment shop.

## UI for one thumb

| Destination | First glance | Interaction |
| --- | --- | --- |
| Adventure | Place, objective, light and the painted scene | An action area below the squad changes from direction to danger to homecoming. At most two primary choices. |
| Party | Three persistent positions, names, HP and the next contribution | Tap a portrait for details. Reorder friends or change a keepsake at the inn. During a decision, inspection pauses the scene and preserves the choice. |
| Journal | Current lead and a short route with the last safe landing | Tap a rescued name to see how Kesh changed. Resume returns directly to the pending choice. |

Use a fixed, side-on view with layered depth. Keep the art above the controls and a clear foot line. The goblin and the shield must read at 320 px. Keep the threat and costs in text outside the artwork. Use Pixelify Sans for titles, bold Nunito for actions and figures, Bitter for voices. Use 48 px minimum targets, visible keyboard focus, 120% text support and reflow on short screens. Offer reduced motion. Pair every sound cue with a written description.

**[Try the three-tab study](study.html).** Open Party or Journal mid-choice, return to Adventure, try both responses and compare the consequences. Numbers are illustrative. The study borrows Guild Street’s art and uses a temporary shield silhouette. It is a navigation mockup.

## Fit with Guild Street

Set the first episode on a side passage of the Drowned Cellars during the guild’s early days. The goblin sees the other side of the flare system. The Cellar King, the Abbess and Rue retain their original stories. Keep the Ways dormant. Fen, Pip, Nettle and the last shift are proposals specific to this story. No shared save is required.

Reuse the painted dungeon strips, species sheets, monster atlas, camera conventions, UI fonts, accessibility settings and test harness. Build a small independent state model for the shift, companions, light, resolved rescues and current decision. Keep the inherited simulation available as reference until the first room proves the new loop.

## First playable after approval

Build one evening with the inn, Pip, one fork, the Wet Stairs encounter and Fen’s return. Show the newly lit shortcut on a second visit. Leave the third spot for Nettle’s later introduction. No additional dungeon or economy yet.

Test with five new players. Can four of them explain who will take damage before the first tap? Does anyone voluntarily choose the second route on replay? Can everyone resume mid-choice after closing the app, and see the changed inn without opening a log? If one choice always wins, adjust the route reward before adding more abilities.
