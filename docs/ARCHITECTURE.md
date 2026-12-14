# Kesh | Architecture and street composition

Kesh is a lived-in trading street on a canal. A player should recognise a destination from its roof and entrance while swiping on a phone. Use the existing paintings as the colour and perspective references. [Character art](ART-STYLE.md) defines the shared detail scale. [Renderer](RENDERER.md) maps the implementation.

## Buildings viewed from the road

![Guild, tavern, alchemist and forge](../public/kesh/hall.webp)

Read these in rows. A guild banner should be legible before the crossed keys are. A shop should still make sense with the sign hidden. Start with a large roof shape, a solid lower storey and a clear entrance. Add one trade-specific feature at eye level. Group small props near a wall or reveal them at a corner. Leave enough bare paving to see where feet land.

| Place | Height at level 1 | Identity and placement |
| --- | ---: | --- |
| Guild | 7.60 | Slate gable, turquoise keys banner, central stairs. Keep the door on the raised landing and the full roof in the guild view. |
| Tavern | 5.87 | Red tile, striped canopy, tankard and warm open counter. Reserve seating and standing space outside the through route. |
| Alchemist | 6.45 | Turret, hanging purple flowers, glowing green bottles. Keep the cauldron reachable and leave a view to the canal. |
| Forge | 5.42 | Broad timber gable, paired red banners, open hearth. Keep the working anvil clear of the painted shop and the walking line. |
| Market | 5.10 | Orange awning and grouped produce. Keep the shallow stall front distinct from the tavern. |
| Shrine | 8.04 | Pale stone, rose window and bell spire. Face the road squarely and leave a break before the cellar steps. |
| Cellar gate | 5.44 | Battlements, purple banners and a dark descending entrance between paired lights. Keep the descent visible. |

![Shrine, cellar gate, market and homes](../public/kesh/chapel.webp)

### Materials and light

Lay irregular warm stone under dark timber framing and pale plaster. Break blue slate or russet tile with dormers, chimneys and occasional moss. Keep posts vertical. Let unequal bays, repairs, overhangs and vines explain asymmetry. Use window boxes and clustered plants to soften junctions. Keep the foreground urban. Repeat quieter roofs and cooler values behind it so the playable door wins.

Paint local form and occlusion into the master. Align live amber spill to the threshold, smoke to the vent and lamp halos to their fixtures. Use the same lamp and flicker at both depths. Keep the gate beam clear, canal shadows cool and window detail visible under bloom. Check daylight as well as dusk.

## Walking west to east

West arch → fountain square → raised guild → tavern → alchemist → canal → forge → market → shrine → cellar gate → east approach. These eleven camera stops serve seven upgradeable plots. The west post shares the gate upgrade. The mill and fountain are landmarks.

- Keep the western arch offset beyond the square. Leave breathing room around the fountain. Stagger frontages in depth along a straight road. Align the gate with the centre of the trench and put painted lantern heads on its near stone piers. Use actual landings, risers and bridge decks for changes of elevation. The guild rise is 1.52 units. Feet, shadows and the paving must follow the same surface throughout.
- Use a common orthographic scale, 25° pitch and zero yaw. Compose with horizontal stop offsets. The river shares the street projection. During a swipe inspect the middle of the glide as well as the stops. Painted facades stand upright on a fixed plane. Align the painted threshold using the sill row, ignoring transparent padding and projecting eaves. Anchor the contact shadow to the terrain.
- Use [quay](../public/kesh/quay.webp) for the western arch and neighbouring roof studies. Use the separate [mill and wheel](../public/kesh/mill.webp) for the working mill. Seat the axle into the right bank, keep the lower paddles in the current and leave the rear falls visible. Check the channel from both banks. Keep spray local and soften the far water boundary.
- The forge and alchemist use solid workshop props. Seat the anvil on its support and the cauldron above its hearth. Contact shadows stay on the floor. Reserve an approach, a standing position behind the prop and a clear exit. Test hands at strike and stir extremes and pass a Stonebound through while occupied. Avoid duplicating the working tool in the foreground.
- Preserve the entrance and sill during construction and upgrades. Current facade height scales by 2.8% per level above one. In rooms, extra fittings indicate rank. For new variants prefer readable changes to the trade, such as a fuller stall or improved flue, while keeping the landmark and its footprint stable.

## Acceptance tour

Capture the guild and canal at 390 × 844, then check short, wide and unfolded screens. Visit all eleven stops at noon and dusk. Check empty and upgraded plots, lamp overlap, roof clipping, signs, wet reflections, bridge joins, workers and passers-by. Open the dungeon dock and an interior to check that essential action stays visible. Compare against the [previous phone tour](https://github.com/gszlin-creator/guild-street/actions/runs/49097522250/artifacts/16669122399). Keep gameplay rules in the simulation.
