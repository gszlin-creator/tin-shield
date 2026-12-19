# The river beneath Kesh

The Gate warden’s sluice key has a use. After floor 8, open **Council → River** or use the painting in **Warren plan**. The quay leads out beneath the inn, below the fishing pool. It is the edge of Kesh. A distant light is the first hint of a neighbour across the water.

| Moon harbour | A letter from Fen | Comparing drills |
| --- | --- | --- |
| ![The river at sunset](art/river-harbour.webp) | ![The toll dispute](art/river-letter.webp) | ![Long paws before refitting](art/river-line.webp) |

These are 390 px game captures with an advanced test settlement. The starting tub looks rather less seaworthy.

## The first sailing

Leave one goblin free. Trade at the Laundry steps for 20 gold and four salvage. Pack six food for the wash house, two for the crew and keep supper at home. The first sailing lasts 20 seconds. The crew returns free. The game unloads goods once, including while away. Open Letters after inviting Pip to find out what happened to the socks.

The Shipyard spends oak, steel and gold. With one smith and one runesmith, new Steel can become Sigils just as quickly as it arrives. Track construction with protection on to reserve the next upgrade. Keep a second smith or learn Twin bellows for the Outer Light, which needs 42 Steel per trip. Alternatively pause Sigils in Stores. It needs the previous landing’s first trip as well as the total trip count below. A batch uses one crew. Pay for the whole batch up front and collect the whole load on return. The manifest fixes the name, crew, duration and pay at departure.

| Stage | First available | Total trips | Oak | Steel | Gold | Batch limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| The leaky tub | Old Gate | 0 | 0 | 0 | 0 | 1 |
| Borrowed pier | Floor 8 | 1 | 40 | 4 | 55 | 1 |
| Rib yard | Floor 11 | 3 | 120 | 16 | 180 | 2 |
| Eel market | Floor 14 | 5 | 240 | 36 | 440 | 3 |
| Moon harbour | Floor 20 | 8 | 480 | 80 | 950 | 5 |

## Fifty changes and their checks

The work was grouped into passes. A row describes a player-facing change and the specific check or design constraint behind it. The separate 50-campaign simulation is described in [the playtest notes](MOBILE-PLAYTEST.md).

| Pass | Change | Check |
| ---: | --- | --- |
| 01 | Reveal a landing after the Old Gate | A new arrival sees the original Den. |
| 02 | Put a painted entrance in the Warren plan | It opens the same quay as Den rooms without changing the lift’s ten stops. |
| 03 | Add a river shortcut to the map | Home patrol continues during trade. |
| 04 | Paint five views of the same bank | Compare the five stage canvases with motion reduced. |
| 05 | Add shifting water glints | Keep the shore still under reduced motion. |
| 06 | Seat a waiting boat hand on shore | Remove that hand while the boat is out. |
| 07 | Bring the tribe standard to the pier | Honour a hero’s colours when selected. |
| 08 | Preview the next shipyard scene | Leave the current stage visible above it. |
| 09 | Pin a shipyard build | Follow the pin from the road and clear it after building. |
| 10 | Link material shortages to production | Paused steel gives an actionable warning. |
| 11 | Trade food at the Laundry steps | Add crew rations to cargo when both cost food. |
| 12 | Send copper to Lock Nine | Require a visit upstream before proceeding. |
| 13 | Supply stew at the salt stairs | Give the kitchen a second customer. |
| 14 | Deliver Sigils to the paper mill | Show the research resource in the load before departure. |
| 15 | Read Rue’s soundings with Tonic | Reach the estuary after the Gardens and last build. |
| 16 | Send steel to the outer light | Require the Crown and a first visit to Rue’s soundings. |
| 17 | Offer dredging | Add a hand and double base salvage for 60% of the base fare. |
| 18 | Offer express delivery | Exchange 25% of base fare for shorter trips, rounded up to beats. |
| 19 | Bundle trips in larger vessels | Reuse the crew and multiply supplies and duration. |
| 20 | Reserve the next supper | A short pantry cancels the entire order. |
| 21 | Show the actual material shortage first | Avoid pulling troops off patrol for unaffordable trips. |
| 22 | Release volunteers by role | Show the number of fighters and slots, then require a separate send. |
| 23 | Count sailors in the population | Exclude them from both jobs and Command tent capacity. |
| 24 | Settle sailings during time away | Reload mid-trip, then advance through the eight-hour cap. |
| 25 | Record the last five paid manifests | Reading a receipt cannot pay twice. |
| 26 | Deliver local rare materials | Count threshold crossings even on five-trip runs. |
| 27 | Link a rare shipment to its recipe | Tide shells, Votive bells and Night orchids retain their existing uses. |
| 28 | Name a vessel at the pier | Keep a chosen name through upgrades and on past receipts. |
| 29 | Let Pip trade socks or patch sails | Compare extra gold with less time. |
| 30 | Let Fen negotiate the toll | Weigh extra salvage against a lighter crew. |
| 31 | Give Brindle a second kettle | Feed crews or add a patient per treatment. |
| 32 | Give Saff the margin of the map | Improve base fares or earn a parcel every other visit. |
| 33 | Preview and seal letters | No effect until sealing. A second answer cannot overwrite the first. |
| 34 | Write permanent Chronicle leaves | Return to the matching stop, letter or building from each entry. |
| 35 | Build the answering lamp | Require three visits per stop and all three seals. Spend 1,800 gold, 240 salvage and 60 Sigils once. Future trips take 20% less time before rounding. |
| 36 | Drill Reeds | One shield and two archers for three slots. |
| 37 | Drill Lanterns | Two shields, a raider, a shaman and an archer for five slots. |
| 38 | Drill Long paws | Six slots train four fighters, including a bugbear and a hob. |
| 39 | Drill Court | Seven slots train a lord, Fomirelin, shield and archer. |
| 40 | Preview six roster statistics | Compare power, guard, max HP, fighters, slots and free hands. |
| 41 | Keep incomplete files useful | Unfilled slots go to raiders when refitting. |
| 42 | Save two exact muster rolls | Store formation and standing tactic with the counts. |
| 43 | Confirm replacement | Cancelling leaves the old roll intact. |
| 44 | Validate recalls at use time | Never take a worker, patient or sailor to pay for a roll. |
| 45 | Repeat mixed files in Intake | Pool single arrivals for the next whole fighter. |
| 46 | Warn when a formation shrinks | Show Loose ranks and actual HP after refitting. A refit cannot heal. |
| 47 | Record the last fatal exchange | Keep the turn, formation, order, damage and remaining enemy HP. |
| 48 | Give contextual retreat advice | Address hunger, exposure, healing or guard. Clear it on a rematch victory. |
| 49 | Offer a fallback patrol | Hold the prior floor for reinforcements until farming stops. |
| 50 | Offer Wait for wounded | Eight seconds remains the default. Opting in extends recovery until the ward empties. |

## Extension rules

Keep port indices, drill destinations and saved leaf names stable. The river uses the existing tick and has one boat. New costs belong in the quote and its validation. A preview must never advance a real voyage. Add new overseas locations to a separate chapter. The final lamp records contact only.

## Trade at the Chief’s Desk

The laundress still offers 20 gold before bonuses. Base fares downstream are 63, 190, 363, 720 and 1,330 gold after rounding for standard single runs. An existing voyage keeps its original quote. The Outer Light takes 120 seconds with an ordinary crew. It returns lens glass as well as salvage and gold. All voyages keep their original manifest until arrival, even when letters, orders or equipment change.

- **Orders** copies the selected port, batch size and mode. Browsing another port leaves that order alone. Stop finishes the current sailing. After each production beat, an idle boat with orders checks the route, cargo, free crew and supper again. Shortages pause dispatch. Reserve up to ten spare hands and 150 extra Food. Tracked construction protection holds its Copper, Oak and Steel back from automatic voyages and workshop inputs. Deliberate one-off purchases and departures remain under the Chief’s control.
- **Crews** use standard deckhands by default. A pilot uses one extra hand for a 15% time saving. A broker uses one extra hand for a 25% base fare bonus. Bonuses from Kesh standing and local stamps add to the broker rate before letter and voyage modifiers.
- **Buyers** at each landing request two, three and four imported parcels plus the corresponding number of local export loads. A delivery pays immediately, earns a local stamp worth 10% on that route and raises city standing. Each point of standing adds 5% across Kesh up to 30%. Some warren rulings also raise standing.
- **Fittings** compete for those imports. Spend 40 Oak, 40 salvage and two each of a pair of imports. Linen and rivets make a padded yoke that frees one base crew member down to a minimum of one. Salt and vellum make waxed charts for 10% shorter trips. Rue oil and lens glass make a lamp hold that doubles imports. Fittings remain on later hulls.
