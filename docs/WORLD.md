# Guild Street — world sheet

**Status: proposal (2026-12-10).** Nothing here is locked. It is a starting sheet for George to cut, rename and push on. Names marked *(working)* are placeholders. Where it touches the game that exists today (species, the Cellars, the Sunken Chapel, the hero lines), it builds on what is already written in `src/data/` rather than replacing it.

Art rules live in [ART-STYLE.md](ART-STYLE.md). This sheet only says *what* is in the world and gives each place a visual note; the architecture guide says *how* to build it.

## In one paragraph

Kesh is a river port at the crossroads of the world that the world has stopped passing through. It was built on top of an older city, Old Kesh, which sat on the hub of the **Ways**: a network of ancient stone gates that once joined the far regions in a step. The Ways went dark and Old Kesh sank. New Kesh did well enough on river trade until the river moved and the new brass rail-line went round it. Now it is damp, cheap, half-empty and a little proud. The guild clears the cellars under one street, and what it finds down there (the crown, the old roads, the buried gardens and eventually the first dead gate) starts to turn the city back into a crossroads. The deeper the heroes go, the busier the street gets.

## Tone and era

Cozy, wry and a bit melancholy, like the hero lines already are. Danger is real below, but the street is a place you want to come home to.

The era is the **lamp age** *(working)*: medieval bones with an industrial revolution running on magic. That gives the "urban fantasy" layer without leaving fantasy:

- **Old magic** is everywhere and ordinary: saints, hedge charms, wards on doorframes, fae bargains.
- **Steam and brass** is new money: rail, pumps, clocks, barges, lift cages, pipes bolted onto old timber.
- **Magitech** runs on **glim** *(working)*, light drawn from saint-glass and drowned pearls and stored in glass cells. It powers street lamps, signs, telegraph crystals and constructs. Glim is the bridge between the old magic and the new machines, and it is already in our loot table in spirit (saint-glass "lets light out slowly").
- **Ancient magic** is what built the Ways and Old Kesh. Nobody alive understands it. The stonebound remember pieces of it.
- **Constructs** are made things: brass and clay golems from the desert (made one at a time, with a will of their own), dwarven engines and frames from the Holds (mass-made, mindless, very good at lifting), paper and lacquer automata from the east, rune-iron wardens from Old Kesh (the Gate warden on floor 8 is one).

What makes it urban fantasy rather than plain medieval: a city with infrastructure and institutions (trams, posters, a newspaper, guild ledgers, a harbour authority, rent), where the magical is mundane and bureaucratic. A vampire can be a landlord. A golem can be on strike. This leaves room to push the look later (glim signage, rail viaducts, night markets) without breaking the base.

**Visual rule for the street:** Kesh is a western port first. New tech is *retrofitted* onto old wood and stone: a pipe along a jetty, a glim cell in an old lantern, a rail bridge over a ruin. It is patched and mismatched, never shiny, until revival starts paying for it. This matches the rugged, overgrown, water-woven direction in the architecture guide.

## Kesh

**Then.** Old Kesh was a gate-city of pale stone, built by people nobody can name, around a great hall of Ways. Something called the **Hush** *(working)* put out every gate in one night about four hundred years ago. The city sank into the river silt. Stories disagree on why.

**Built over.** New Kesh grew on the roofs of the old one: timber, slate and clay tiles, warehouses on stone piers, canals where the old streets ran. Every cellar on Guild Street opens, eventually, onto a street that is not on any map. (This is what the rusted crown's stamp, the Understreet and the Broken Vault already say.)

**Why it is fading.** Two things, one old and one new:
1. **The river moved.** A flood about forty years ago swung the main channel east. The quays silted, the lower warehouses flooded, and the Drowned Cellars got their name. The old channel is now the Mire, where many mirefolk live. (A mirefolk intro already remembers "Kesh before the river moved".)
2. **The rail went round.** The Brass Line *(working)*, the dwarf-built steam-and-glim railway between the big cities, crossed the river twenty miles upstream. Caravans followed it. Kesh kept the barges, the smugglers and the cheap rent.

**Now.** A walled port of jettied houses, empty shopfronts, a dry harbour crane, one working bridge and a lot of damp. Goblins hold the gutters and the night shifts. The harbour master still files reports nobody reads. The bell in the drowned chapel still rings under the water on some nights, and everyone pretends not to hear it.

**The hook.** The Ways are not dead, only asleep, and the hub is under Kesh. The guild does not know this at first. Each zone it clears gets closer to the old hall. Every gate relit is a trade route reopened: a step to a far region instead of a month on the road. That is what turns Kesh back into a market, and it is the only thing in the world the Brass Line cannot compete with. (George, 2026-12-10: keep the Ways; the gates bring trade, and levels draw merchants and envoys.)

## The class book and the fourth charter

The guild keeps a page for every trade an adventurer learns. After the first expedition returns, the clerk opens the book to the crew. A returning ferry hand can spend a season studying magic and still take up the old work. The clerk settles experience at dawn against the page signed for each job.

When the Cellar King falls, Kesh recognises the guild’s authority to certify experienced crews. The ferry hands and bell watch teach Warriors. The reed beds and watchtowers train Rangers. Rogues work the locks and salvage yards. Mages learn from glassworkers and lamplighters. These are local callings. The first Way remains a later discovery.

The salt merchant pays for a fourth charter after the first escort. Only the largest guild hall has room for its dispatch desk.

## The six peoples of the street

How each species fits Kesh and the wider world. Their `about` lines in `src/data/species.ts` stay as they are; this is background for lines, villagers and events.

| Species | Where from | Place in Kesh | Hook |
| --- | --- | --- | --- |
| Goblin | Born in Kesh's gutters and roofs for generations | The underdogs: night shifts, lamp-lighting, rat work, small fixes | They stayed when everyone left. Revival is their street getting better, and some worry it will stop being theirs. |
| Human | Everywhere; most Keshi are Lowmarch humans | Traders, clerks, lamplighters, families with a market stall | The ones who stayed and the ones who come back. Visitors from every region are mostly human. |
| Burrowkin | The salt hills north of the river | Miners, cooks, tunnel-shorers; they know how to hold a ceiling up | Old trade partners of Old Kesh's builders; their songs name streets that are now underground. |
| Corvi | Cliff rookeries in the eastern mountains, scattered along every road since | Couriers, rumour-traders, roof-walkers | The corvi courier routes are older than the Brass Line, and they kept running when the Ways went dark. A good source of news from every region. |
| Mirefolk | The Mire, Kesh's old river channel | Drain-keepers, potion folk, ferrymen on the canals | The river leaving made their home. They are quietly the people who know where the water goes, which matters a lot below. |
| Stonebound | Old Kesh itself | Rare, slow, honoured and a little in the way | Living stone from the sunken city, woken over the centuries. They remember fragments of the Ways. They are **not** constructs, and are touchy about golems. |

## Regions

Five peoples-and-places George named, plus the wild places where the big creatures live. Each has a visitor role and an architecture note so the street can borrow from it. The note says what is distinct; the base materials and lighting stay those of ART-STYLE.md.

### The Lowmarch — home *(working)*
Western medieval river country. Market towns, abbeys, castles on hills, a parliament of guilds that argues about tariffs. Kesh is its old southern port.
- **Visual:** what the street already is. Jettied timber over stone, clay and slate roofs, arches over streets, iron lamps, banners. Rugged, leaning, ruins overgrown with trees and vines from the stonework.
- **Magic and tech:** parish saints, hedge charms, guild-made steam pumps and clocks, the Brass Line's soot.
- **Visitors:** pilgrims, tax men, rail engineers, knights who have run out of wars.

### The Lantern Isles *(working)* — East Asian-inspired
An archipelago of terraced mountain islands across the eastern sea. Shrine roads, spirit courts, lacquer workshops, kite ships. They kept more of the old magic than anyone and treat it as a craft.
- **Visual:** curved tile roofs with upturned eaves, layered pagoda towers, dark cedar posts with red lacquer, paper screens lit from inside, stone lanterns, rope-and-paper charms, gates of two posts and a double lintel, maples and pines growing out of stone walls. In Kesh: a lantern row with paper signs hung under Lowmarch eaves.
- **Magic and tech:** paper and lacquer automata, spirit-bound kites, tea-house fae (fox spirits who run honest-ish gambling houses).
- **Visitors:** lacquer merchants, sword pilgrims, kite-couriers, a fox who is very clearly not a person.
- **Link:** the corvi rookeries are in their mountains, so corvi bring their news first.

### The Sunvault *(working)* — desert
A great desert of glass-sand flats, canyon cities and buried sun temples. Caravan states run by artificer clans. The best constructs in the world come from here, built from clay, brass and old sun-script.
- **Visual:** sandstone and mudbrick with rounded corners, domes, windcatcher towers, deep arcades with striped awnings, brass astrolabes and orreries on roofs, blue and turquoise tile, palms in courtyards. In Kesh: a caravanserai with a courtyard and a domed gate, brass golems carrying crates.
- **Magic and tech:** golems (clay workers, brass guards, giant canyon colossi), sun-script wards, sail-carts on the salt flats.
- **Visitors:** caravan masters, artificers, golems with their own papers, glass-sand traders.
- **Link:** Sunvault and the Holds are rivals in the same trade from opposite ends. A golem is a crafted being with sun-script in its chest, one of a kind, and partly a person in law. A dwarven frame is a machine, built by the hundred, with no mind at all. The desert thinks dwarves make slaves of metal; the Holds think the desert makes metal that talks back.

### The Deepforge Holds *(working)* — dwarven magitech
A federation of mountain holds under the northern ranges, linked by rail tunnels and cog-lifts. The industrial power of the age: they refine glim from deep crystal at scale, build the engines, and built and run the Brass Line. Practical, proud, unionised, and fond of a good rule.
- **Visual:** halls carved straight into the rock with stepped, geometric facades and huge banded stone lintels; copper and bronze plating, riveted iron, cog-wheels the size of houses, pistons, chimneys venting steam, rune-channels cut into stone that glow with glim. Their glow is a cool teal against everyone else's warm flame, used as the one accent. In Kesh: a freight depot and pump-house on stone piers with copper pipes along the canal, and a cog-lift down into the Cellars.
- **Magic and tech:** rune-circuits (runes cut into metal as wiring), glim furnaces, steam-and-glim engines, mining frames and lift-walkers, rune-iron rails. Mindless constructs only, by guild law.
- **Visitors:** rail engineers, foundry factors, a union steward, a consul with a ledger thicker than she is.
- **Link:** the Holds built the railway that bypassed Kesh, so their envoy is the first who comes for the Ways: freight through a gate beats freight through a mountain. Rival-and-partner to the burrowkin (both dig; they argue about how). The stonebound are wary of people who cut living rock.

### The Vigil *(working)* — the old religious seat
A holy city of basilicas on seven hills, seat of the Church of the Vigil, which keeps the lamps against the dark and the dead. Old, rich, solemn, full of archives and secrets. The Sunken Chapel was once its Kesh outpost, the abbey that tended the physic gardens. Its link to the Ways stays in the sealed archives until the guild reaches Old Kesh.
- **Visual:** white and honey marble, domes and colonnades, bell towers, huge rose windows of saint-glass, cloisters, statues of saints in niches, gilded bronze doors, candle racks everywhere. In Kesh: a chapter house with a small dome, a bell tower and lit saint-glass, which glows at night.
- **Magic and tech:** saints' relics, wards, the Vigil's lamp-keepers and inquisitors. The church *also* invented glim (it learned to draw light from saint-glass) and is uneasy about what the rest of the world does with it.
- **Visitors:** pilgrims, archivists, a very polite inquisitor, relic merchants (some honest).
- **Link:** they want the Abbess put to rest and the chapel's records back, and they know more about the Hush than they say.

### The wild places
Where the big creatures come from. These are not nations, more like weather.
- **The Gloamwood:** an old forest north of the Lowmarch where the fae courts and the elves live, and where the moon is a bit larger than it should be. Elves are an old, aloof forest people who trade rarely and remember the builders of Old Kesh. Fae are bargain-makers, never quite people. Werewolves come from the woodland villages along its edge, cursed families with a long truce with the Vigil.
- **The Velvet Courts** *(working)*: vampires are an old aristocracy that never left the cities. In the Lowmarch they own banks, theatres and a lot of property, including, quietly, half the empty warehouses in Kesh. They live by night, by contract and by etiquette.
- **The Ember Peaks:** volcanic mountains past the desert where dragons nest. Dragons are rare, ancient and treated like weather and kings at once. A dragon over Kesh is an event, not a fight.
- **Undead** are everywhere the Hush left a mark, and thickest under Kesh. Not a nation: drowned smugglers, the Abbess, the acolytes, the wardens who still keep their posts.

Fantasy-first rule (from ART-STYLE.md): don't over-humanise the non-human races and monsters. Fae should feel wrong in a pretty way, dragons should feel huge, golems should feel made, undead should feel stuck.

## How progress revives the city

The idea is one loop: **delving relights gates, gates bring trade, and the street's levels decide who stays.** A relit Way opens a region's route. Its merchants and envoys come through to look, and they settle only on a street that can host them, so raising buildings is what turns passing interest into a district. The table maps today's milestones and plausible next ones. Numbers and gates are suggestions for the gameplay thread, not specs.

| Milestone (today or planned) | What changes in Kesh | New visitors | Unlocks |
| --- | --- | --- | --- |
| Start: one street, one goblin | Shuttered shops, dry crane, rain | Goblins, a few humans | Guild, tavern, market, gate |
| Forge lit, first parties home | Lamps relit on the street; a barge ties up | Lowmarch traders, burrowkin | Forge, bounty board |
| Cellar King down, crown in the hall | The crown proves the guild's claim to the old street; the harbour master commissions ferry repairs | Corvi couriers, mirefolk ferrymen | Alchemist; the quay (fishing quay in the layout) |
| Shrine raised | Pilgrims stop on the way to the Vigil | Vigil pilgrims | Shrine; Vigil events |
| Sunken Chapel entered | Bell heard from the street at night; Vigil sends people | Vigil archivists, a fox from the Isles who "heard a bell" | Chapter house plot; Bridge Square |
| Abbess at rest | The river drops, exposing a greenhouse roof. A restored ferry can now supply the Salt Road | Lantern Isles merchants | Lantern row; first festival |
| Poison Gardens cleared | The sluice runs clear and rue blooms by the apothecary | Garden keepers | Dry channel to Old Kesh |
| Later, the first Way relit | A stone arch in the Cellars wakes; something walks through | One region at a time, by which gate opens | That region's district |
| More Ways | The Holds build a Brass Line spur to Kesh | Rail crowds, golems, Velvet Court investors | Station, caravanserai, night market |

**Districts** *(all working names)* along the canal, which is the planned z-axis expansion: the Quay, Bridge Square, Lantern Row (Isles), the Caravanserai (Sunvault), the Freight Yards (Holds), Chapter Hill (Vigil), the Night Market (fae and Velvet Courts, open after dark), and in the far future the Brass Line station on a viaduct over the old ruins.

**Merchants and envoys.** Two kinds of arrival per region, both drawn by levels:
- **Merchants** come when a gate opens and the street can trade: a market of a given level hosts a regional stall (Isles lacquer and tea, Sunvault glass and golem parts, Vigil relics and candles), buying that region's favourite loot at a premium and selling a few regional goods or kit looks. Each further level of market or tavern can host another.
- **Envoys** come when the guild's level and deepest floor make it worth courting. An envoy is a named character on the street (a Vigil archivist, an Isles trade-consul, a Sunvault artificer, later a Velvet Court banker) who brings regional bounties, asks for a building or plot in their style, and opens that region's district when their asks are met. Envoys are the hook for events and future zones.
- Interest is earned, not given: a region's merchants and envoys can be shown arriving at the gate, looking around, and leaving if the street is not ready yet, which tells the player what to raise next.

**Visitors on the street.** Villager passers-by (the planned pool of about 30) can carry this: each region adds a few villager looks to the pool when its milestone is hit, so the street fills up and changes accent without new systems. Some visitors could be recruits: rare new species much later (an elf, a fox-spirit, a small golem) without breaking the six-species core.

**Events.** Seasonal, tied to the twelve-day seasons, each one a reason for a themed bounty and a street look:
- *Spring:* **Kite Week** (Isles): kites over the street, a kite-courier bounty.
- *Summer:* **Sandglass Fair** (Sunvault): a caravan in the square, golems for hire, double market prices for glass.
- *Autumn:* **Hunter's Moon** (Gloamwood): a bigger moon, werewolf patrols, a fae market in the fog.
- *Winter:* **Bell Night** (Vigil): candles in every window, the chapel bell rings once, undead restless below.
- *Rare:* **Dragon overflight** (ash weather for a day, everyone watches the sky), **Velvet Ball** (night-only, a vampire buys a building), **Golem strike** (the crane stops), **Holds Engine Fair** (a walking lift-frame demonstration in the square, which goes slightly wrong).

## Future zones

The Chapel ends at 14 and the Poison Gardens at 20. Keep the first crossing and the reveal of the gate network for a later chapter. See [After the bell](EXPANSION.md) for the proposed sequence.

1. **Poison Gardens**, floors 15 to 20. The flood drowned the Chapel’s physic garden. Follow a violet petal from the quay to Mother of Rue, who has held back the poisoned water for forty years. Saving the water is the guild’s first great public work.
2. **The Way Hall** *(working)*, tentatively floors 21 to 26 or later. Old Kesh proper. Pale stone streets, dead gates, rune-iron wardens, stonebound memories. The boss is the hall's last keeper. Clearing it relights the first Way. Ancient magic and constructs.
3. **The Brass Sump**: a dwarven pump-works the Holds' engineers flooded and abandoned under the river when the rail went elsewhere. Steam, runaway mining frames, glim leaks, a lift-walker foreman still running its last shift. Clearing it brings the Holds' envoy with a contract. Steampunk and magitech.
4. **The Mirror Orchard**: a fae hollow under the old orchard district where the seasons are wrong and the doors lead back to where you came from. Fae and elves. Entered through a relit Way to the Gloamwood.
5. **The Velvet Crypts**: the undercroft beneath a vampire house's warehouse. Elegant, red, candlelit, full of contracts. Vampires and their thralls.
6. **The Lantern Shrine**: through a Way to the Isles, a mountain shrine overrun by spirits after the Hush. Paper constructs, fox spirits, a spirit court.
7. **The Glass Tomb**: through a Way to the Sunvault, a buried sun temple with golem guardians and a colossus.
8. **The Ember Hoard** *(endgame)*: a dragon's hoard flue under the Peaks. Not a kill, maybe a bargain.

## Open questions for George

- Names: are the working names close, or should the regions sound more like a specific mood? Does the world need a name?
- How far should tech go on the street itself? This sheet keeps it retrofitted and humble until late.
- Should new species ever join the hero book, or should visitors stay villagers and event characters?
- Which region should be on the other side of the first Way, once the Gardens and Old Kesh are behind us?
