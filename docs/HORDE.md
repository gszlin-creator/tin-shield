# Goblins! · Founding a tribe

The Chief left home to try a ridiculous idea. What if goblins planned ahead? The first rat gives up a prisoner. Pip needs a bed. The next three want supper. A place under the Copper Kettle becomes a warren, and the warren can send an army into Kesh.

## One population

The Chief always leads. Every other goblin is available, working, marching or recovering. A job change moves people between those counts. Group sizes of 1, 5, 25 and All clamp to available people. Roles open through buildings and campaign clears. Ranks celebrate population milestones.

| Population | Rank |
| --- | --- |
| 1 | Outcast |
| 2 | Gang |
| 6 | Tribe |
| 21 | Warband |
| 51 | Swarm |
| 151 | Horde |
| 500 | Goblindom |

Pip joins on the first win. Later arrivals wait for beds and cost two food each. Optional automatic welcomes happen on victory if the next meal stays covered. The final bunkhouse holds 600. Every twenty seconds the tribe eats one food per six goblins, rounded up. Hunger reduces power by 30 percent until food recovers.

## A two-second beat

The Den works during fights, retreat and recovery. Gatherers supply Copper, Oak and Food. Smiths, Cooks, Brewers and Runesmiths convert supplies into Steel, Stew, Tonic and Sigils. Crafting protects the next building budget and meals. The room view shows the reserve and pauses the work animation on shortages.

Adventure resolves one attack per beat. Brace, Charge and Rally modify that beat, then share two beats of cooldown. Every third enemy swing is heavy. The forecast includes queued Brace and available Tonic. Killing the enemy cancels its swing. Loose ranks heal on victory. Stack adds guard at three marching, Swarm boosts power at twelve and Goblintide doubles every third attack at forty. A formation falls back to Loose ranks when understaffed.

Defeat costs eight seconds. Wounded troops return individually every sixteen seconds, or six with an Infirmary. Three consecutive defeats on a floor cause a retreat. The Map can advance on first clear and stops before bosses. Rescue Fen on floor five and build the Command tent for automatic orders. Free Saff on floor fourteen. Clear all twenty floors, reach 500 goblins and research the Crown of Kesh to become King.

Each cleared floor gives a permanent Hoard bonus. Claw, Shell and Spark each hold one extra effect. A pair from one family adds ten percent power. Research uses gold and Sigils.

## Presentation and verification

The published pixel build uses the earlier Guild Street art and rigs. For new artwork, follow the [Codex character reference](CODEX-ART.md). Keep allies behind the leader and give enemies a distinct lane. Show the exact marching count beside health. Represent large forces with selected ranks and group sprites. Keep text and health labels outside the moving artwork.

Use the same five tabs on every screen. Keep the dock fixed on touch devices, with a single vertical page and room for the last control above the dock. Defer automatic redraws while touching or scrolling. Preserve reading position on room changes. Use a separate scrolling menu on wide fine-pointer devices.

Run the fresh campaign simulation in src/horde/tribe.test.ts and the browser checks described in the README. The simulation makes choices every ten seconds and tests reachability. It does not predict normal player timing. Check a real phone for safe areas, keyboard behaviour and sustained frame rate when available. Older solo design notes remain useful for the atlas, rigs and touch guidelines.
