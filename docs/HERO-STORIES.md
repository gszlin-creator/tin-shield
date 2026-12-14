# Hero stories and traits: design proposal

Status: **proposal, not built.** Written 2026-12-10 for George to review. Nothing here changes code yet.

## The short version

Heroes should feel like they have lived through the runs you sent them on. Today most of what makes a hero different is flavour text from small fixed pools, and half the quirks do nothing. This proposal does three things:

1. **Make every trait matter, and make many more of them.** Quirks go from 8 (4 working) to about 40, injuries from 4 to 14, and all of them are data entries with declared effects, so a big pool stays balanceable. A budget per rarity tier, caps per effect channel, and a headless sim harness keep the numbers honest.
2. **Make the words react to the hero.** Barks and story lines are picked by tags (situation, archetype, species, quirks, injuries, floor, weather, morale, friends in the party) from a much bigger line library, about 1,100 lines, up from about 110.
3. **Make stories come from what happened.** Each run keeps a small record (who got hurt where, who shielded whom, who called the retreat, what the courier did). At home, rules turn the record into story beats that go into the hero's history, the ledger and the away recap, and later lines can call back to them.

Everything stays rule-driven and deterministic at runtime. AI is used only while writing content, as a drafting tool for line pools that are reviewed and committed as data. The reasons are below.

## Rule-driven vs AI at runtime

Rule-driven wins for this game, and not only on cost.

- **Running cost.** A runtime AI writer needs a server holding an API key (the game is a static GitHub Pages site with no backend today), and every bark is a paid call that grows with players and play time. An idle game generates a lot of events while you are away, so that bill grows exactly when nobody is looking. Rule-driven text costs nothing per player.
- **Offline catch-up.** The sim replays hours of absence in one go with a seeded RNG. Generated text would mean network calls in the middle of a catch-up, or a recap that reads differently from what happened.
- **Determinism and tests.** Same seed, same story. That keeps `loop.test.ts`-style tests meaningful and makes bug reports reproducible.
- **Voice.** The current lines have a dry, warm voice. A curated library keeps it. A runtime model drifts, and needs moderation for a game with a public build.
- **In-browser models** avoid the API bill but cost a large download and battery on a phone, for one-line barks. Not worth it.

Where AI does help: drafting the expanded pools below (hundreds of tagged lines), proposing quirk ideas, and spotting gaps (a situation with no line for a tag combination). The drafts are edited and committed to `src/data/`, so the shipped game never calls a model.

## What the code does today

From a read of `main` at `92c6bb9`.

| Piece | Where | What it does |
| --- | --- | --- |
| Intros | `INTRO` in `src/data/lines.ts` | 2 per species, `{name}` filled in. |
| Barks | `BARKS` in `lines.ts` | 8 archetypes × 6 situations × 2 lines. Picked with `pick()` on the sim RNG. |
| History | `remember()` in `src/sim/heroes.ts` | Plain strings, last 6. Only three are ever written (5 clears, 3 first-doors, 3 retreats). |
| Archetypes | `src/data/personalities.ts` | Real multipliers: retreat tolerance, loot, injury, speed, risk, protect, morale. |
| Quirks | `src/data/traits.ts`, earned in `maybeQuirk` in `src/sim/advance.ts` | Max 2. |
| Injuries | `traits.ts`, rolled in `bruise()` | Max 2, flat strike or grit penalty. |

Things that are broken or unused:

- **Four quirks do nothing.** `brightkettle`, `shinyeye`, `crownbitter` and `doorfirst` are text only. Bright kettle promises slower morale sag.
- **`ratwise` crowds out the rest.** It has a 20% roll on every floor-1 clear, so with a cap of 2 most heroes fill a slot with it early.
- **`BARKS.supply` and `BARKS.support` are never shown.** `barkFor()` in `src/sim/flares.ts` uses a fixed sentence for those flare kinds and only uses the archetype pool for extraction.
- **`SPECIES_ASIDE` is never used.**
- **`hero.grit` is never read.** Level-ups raise it, but only the injuries' grit penalty is used, and that is folded into guard.
- **Injury text and effect disagree.** Limp says the march home takes longer, but slows every floor. Torn ear says they hear rats early and bells late, but is a strike penalty.
- **Morale barely moves.** It changes only with food, rest and starting archetype. Injuries, deaths, wins and friends do not touch it.
- **Text uses the sim RNG.** Adding one line to a pool shifts every later roll, so a writing change can change loot and deaths. This has to be fixed before the pools grow.

## Principles

1. **Effects are data.** A quirk or injury is a list of effects on named channels with optional conditions. The sim reads channels; it never checks a quirk id by name. Adding the fortieth quirk is a data edit plus its earn rule.
2. **Text never changes outcomes.** Line choice uses its own RNG, seeded from the hero's `seed` and an event counter. Pools can grow or be rewritten without moving a single sim roll.
3. **Every trait is a trade or a story.** Common quirks are small and plain. Stronger ones carry a drawback. Flaws exist, and most can be overcome into a related virtue.
4. **Stories are earned.** A quirk, beat or epithet is caused by something in the hero's record, and the text says what.
5. **Save-safe.** New fields get defaults in `src/sim/save.ts`. Old string history is wrapped, not dropped. Save version stays 1.

## The trait system

### Effects and channels

```ts
type Channel =
  | 'power' | 'threat' | 'loot' | 'kitDrop' | 'floorTime' | 'returnTime'
  | 'injuryTaken' | 'lastingChance' | 'tolerance' | 'moraleLoss' | 'moraleGain'
  | 'rest' | 'courierTime' | 'foodUse' | 'xp'

interface Effect {
  channel: Channel
  mul?: number          // 1.08 = +8%
  add?: number          // flat, for tolerance and morale
  scope: 'self' | 'party'
  when?: Condition      // all fields must hold
}

interface Condition {
  floorMin?: number; floorMax?: number; boss?: boolean
  night?: boolean; weather?: WeatherId[]; season?: SeasonId[]
  hpBelow?: number      // share of heart
  partySize?: [number, number]
  fed?: boolean
  withArchetype?: ArchetypeId; withSpecies?: SpeciesId
  bonded?: boolean      // a bonded friend is in the party
}

interface TraitDef {
  id: string; name: string; text: string
  kind: 'quirk' | 'flaw' | 'injury' | 'scar'
  rarity: 'common' | 'uncommon' | 'rare'
  effects: Effect[]
  earn: EarnRule        // see below
  conflicts?: string[]  // cannot be held together
  becomes?: { id: string; after: EarnRule }  // a flaw that can be overcome
  tags: string[]        // fed to line selection
}
```

`derive.ts` gets one function, `channel(state, party, heroes, name, ctx)`, that multiplies the matching effects. Every current `hasQuirk(...)` and `quirks.includes(...)` check becomes a channel read.

### Balance framework

**Budget.** Each trait's value is measured by the harness (below) as the change in a hero's expected contribution: gold per hour, floors per hour, and harm (injuries and deaths per hour, weighted). The bands:

| Rarity | Net budget | Drawback | How often earned |
| --- | --- | --- | --- |
| Common | +2% to +4% | none needed | most heroes get one by level 4 |
| Uncommon | +4% to +7% | a real one, or a narrow condition | about one in three heroes by level 8 |
| Rare | +7% to +10% | required | a story moment: boss, death, long streak |
| Flaw | −2% to −5% | is the drawback | from bad runs; most can turn into a virtue |
| Injury | −3% to −8% | | from lasting hurts; tended at the shrine |
| Scar | −1% to +1% | | a healed injury leaves a mark with a small upside |

Party-wide effects are scored at the party's average size, so a +5% party loot quirk costs more budget than +5% on self.

**Stacking caps.** After all traits, archetypes and kit are applied, each channel is clamped per party:

| Channel | Floor | Ceiling |
| --- | --- | --- |
| loot | ×0.75 | ×1.35 |
| threat | ×0.80 | ×1.15 |
| power (from traits only) | ×0.90 | ×1.15 |
| floorTime | ×0.80 | ×1.30 |
| injuryTaken | ×0.50 | ×1.50 |
| tolerance | −0.15 | +0.15 |

Party-scope copies of the same trait do not stack (two Rat-wise heroes are one Rat-wise party). Self-scope effects stack only across different traits.

**Slots.** Two trait slots, a third at level 6. Flaws use a slot, which is the cost of a flaw beyond its numbers. Injuries keep their own two slots. A hero offered a quirk with full slots keeps what they have; the new one becomes a ledger line ("almost picked up a habit") so nothing is silently lost. A later phase can let the player choose.

**Earn rules.** Each trait has a rule over the hero's record, not a flat roll per floor, so early quirks no longer crowd out later ones:

```ts
interface EarnRule {
  on: 'clear' | 'retreat' | 'home' | 'injury' | 'death' | 'flare' | 'level' | 'dawn'
  need?: Partial<Record<RecordKey, number>>   // e.g. { floor1Clears: 12 }
  when?: Condition
  archetype?: ArchetypeId[]; species?: SpeciesId[]; classId?: ClassId[]
  p: number                                     // chance once the need is met
}
```

`hero.record` grows from 3 counters to about 20 (clears per floor band, night clears, storm clears, runs hungry, runners received, hits taken for others, retreats called, near-deaths, partymates lost, bosses, kit found, and so on). These are cheap integers and also feed epithets and beats.

### The harness

A new script, `npm run sim:traits`, runs the sim headless with no DOM:

- 200 seeded rosters, each played for 12 game hours on Keep delving with a fixed play policy (answer flares with carts, kit out, upgrade in a set order).
- For each trait, the same rosters run with one hero given that trait and with that slot empty. It reports the change in gold per hour, floors per hour, deepest floor, injuries per hour and bold-run deaths, with a 95% interval over the 200 seeds.
- It flags any trait outside its rarity band, any channel that hits its cap in more than 10% of floors, and any trait that more than 25% or fewer than 1% of heroes earn by hour 12.
- It also prints the acquisition table: how many traits a hero holds at levels 4, 8 and 12, and how often each is earned.

A small version (20 seeds, 3 hours, coarse bands) runs in Vitest so a data edit that breaks a band fails CI. The full run is for tuning sessions and its table goes into the PR.

Two more tests guard the principles: a determinism test (same seed, same ledger) and an isolation test (shuffle every line pool, gold and deaths unchanged).

## The expanded catalogue

Target counts:

| Content | Today | Target |
| --- | --- | --- |
| Quirks (common / uncommon / rare) | 8 (4 work) | 30 (14 / 10 / 6) |
| Flaws | 0 | 10, 7 of them can be overcome |
| Injuries | 4 | 14 (8 lasting, 6 minor that heal) |
| Scars | 0 | 8 |
| Intros | 12 | 72 (12 per species) |
| Barks | 96 | about 900, of which about 400 conditional |
| Species asides | 6 (unused) | 36 |
| Story beat rules | 0 | 40, with 3 to 6 texts each (about 180 lines) |
| Epithets | 0 | 30 |

Numbers below are starting values for the harness to tune, not final.

### Quirks: the existing eight, fixed

| Quirk | Rarity | Effect | Earned |
| --- | --- | --- | --- |
| Rat-wise | common | party loot ×1.08 on floors 1–4 | 12 floor 1–2 clears, then 30% |
| Pack-rat | common | 25% chance per clear of one extra pile from that floor's drop table | greedy or corvi, 10 clears, 25% |
| Lock-ear | uncommon | party threat ×0.92 on floors 3, 7 and 8 (traps and old locks); floor time ×1.08 | tinkerer or scout, 4 smuggler-trap clears, 30% |
| Kin-guard | uncommon | when a partymate under half hp is hit, damage ×0.75, and this hero takes a share | took 3 hits while a friend was low, 40% |
| Bright kettle | common | party morale loss ×0.6; +4 morale to the party at home | sunny or burrowkin, 3 hungry floors survived, 35% |
| Shiny-eye | uncommon | kit drop chance ×1.3 for the party; floor time ×1.06 | corvi or greedy, found 2 kit pieces, 30% |
| Crown-bitter | rare | power ×1.08 on floors 5–8; tolerance −0.05 there (calls the turn sooner) | was in the party that killed the King, 60% |
| Door-first | common | takes the first bruise on a floor instead of the frailest; party floor time ×0.94 | led through the door 6 times, 40% |

### Quirks: a sample of the new ones

| Quirk | Rarity | Effect | Earned |
| --- | --- | --- | --- |
| Night-eyed | common | party night threat penalty halved | 8 night clears, 30% |
| Weatherworn | common | weather threat ×0.95 in rain, fog, snow, storm | 6 clears in bad weather, 30% |
| Slow eater | common | 20% chance a cleared floor uses no food | survived 4 floors hungry, 30% |
| Stair-sure | common | return time ×0.85 | 20 runs home, 25% |
| Ledger-minded | common | +4% gold on the run, nothing else | human, 10 runs, 25% |
| Quick to mend | common | rest ×0.85 | rested 15 times fed, 25% |
| Nose for damp | common | party threat ×0.95 on floors 2 and 4 (slime and stacks) | mirefolk or 10 such clears, 30% |
| Stone-patient | common | tolerance +0.05; floor time ×1.04 | stonebound, 8 clears, 35% |
| Cook's friend | common | +6 morale gain from meals for the party | burrowkin, fed 10 times, 30% |
| Runner's favourite | common | courier time ×0.85 for this party's flares | received 4 runners, 30% |
| Steady hands | uncommon | lasting-injury chance ×0.6 (self); strike −1 at night | 3 near-deaths survived without a lasting hurt, 35% |
| Lamp-keeper | uncommon | party morale loss ×0.7; floor time ×1.05 | was speaker on 4 coped supply flares, 35% |
| Grave-calm | uncommon | tolerance +0.08 when a partymate is under a third hp | loyal or warden, saw a partymate nearly die twice, 30% |
| Wall-at-back | uncommon | injuryTaken ×0.8 (self) in parties of 1–2 | 6 solo or pair runs, 30% |
| Bell-ear | uncommon | flare timer +10 s for this party | heard 5 extraction flares answered in time, 30% |
| Scavenger's eye | uncommon | loot ×1.1 on retreats (keeps more) | called 4 retreats, 35% |
| Lantern-sworn | rare | power ×1.06 and morale floor 30 (self) | a partymate died on their run, 70% |
| Kingbreaker | rare | power ×1.12 on the boss floor; xp ×1.1 | struck the King's last blow, 100%, one hero ever |
| Twice-returned | rare | first lethal hit per run leaves 1 hp instead (self) | survived two runs at under 10% hp, 50% |
| Understreet-born | rare | reach +0.5 on floors 6–8; threat ×1.06 on floors 1–2 (bored) | 15 clears below the King, 40% |

### Flaws, and how they turn

| Flaw | Effect | Earned | Can become |
| --- | --- | --- | --- |
| Rat-shy | power ×0.94 on floors 1–2 | lasting injury on floors 1–2, 50% | Rat-wise, after 10 clean floor 1–2 clears |
| Stair-sick | tolerance −0.08 on the floor where it started | retreated from the same floor 3 times | "Finally beat it" beat, then Stair-sure |
| Light sleeper | rest ×1.2 | 5 runs home hungry | Quick to mend, after 8 fed rests in a row |
| Hoarder | 10% of the run's gold "goes missing" (it turns up as a beat later) | greedy, 20 runs | none; a funny one to keep |
| Glory-sick | tolerance +0.1 on floors 5+ (stays too long) | glory-hound who missed the King kill | Kingbreaker, if they land the blow later |
| Grieving | morale −15, power ×0.95 | lost a bonded friend | Lantern-sworn, after 5 runs |
| Jumpy | floor time ×0.92 but injuryTaken ×1.15 | hothead, 3 injuries | Door-first |
| Bitter tongue | party morale gain ×0.8 | lost morale below 20 three times | Bright kettle, after 6 runs with a sunny hero |
| Cellar cough | moraleLoss ×1.3 | Damp cough healed badly | Nose for damp |
| Haunted | at night, tolerance −0.1 | saw the Gate warden (floor 8) and retreated | none |

### Injuries and scars

Lasting injuries keep the current gate (not on shielded runs, max 2) and each now does what its text says. Minor injuries are new: they come from bad bruises without the lasting roll, cost a little, and heal at dawn after two rests.

| Injury | Kind | Effect |
| --- | --- | --- |
| Limping | lasting | return time ×1.3, floor time ×1.04 (was ×1.12 floor time). Every lasting injury also costs 1 grit. |
| Damp cough | lasting | moraleLoss ×1.4; power ×0.95 in rain and fog |
| Shaky grip | lasting | weapon strike from kit ×0.8 |
| Torn ear | lasting | threat ×0.96 on floors 1–2 (hears rats); courier time ×1.15 (misses the bell) |
| Cracked ribs | lasting | heart −3 |
| Bad eye | lasting | kit drop ×0.85; strike −1 |
| Burned hand | lasting | off-hand guard ×0.7 |
| Night terrors | lasting | at night, tolerance −0.08 and rest ×1.2 |
| Bruised | minor | power ×0.97 |
| Twisted ankle | minor | floor time ×1.05 |
| Bite fever | minor | rest ×1.3 |
| Split lip | minor | none; a bark tag only |
| Slime burn | minor | guard −1 |
| Rattled | minor | tolerance −0.05 |

**Tending.** The shrine gets a job: at shrine level 1 a hero can be tended for gold and a day of rest, which removes one lasting injury and leaves a scar.

| Scar | Effect |
| --- | --- |
| Crooked knee (from Limping) | none; heroes nod at it |
| Rasp (from Damp cough) | +2 morale to the party in rain |
| Gloved hand (from Shaky grip) | none |
| Notched ear (from Torn ear) | threat ×0.98 on floors 1–2 |
| Old ribs (from Cracked ribs) | heart −1 |
| Squint (from Bad eye) | none |
| Shiny palm (from Burned hand) | none |
| Lamp habit (from Night terrors) | carries a lamp: −5% floor time at night |

**Grit gets a job.** Grit already rises every other level and falls with injuries, but nothing reads it. Proposal: lasting-injury chance ×(1 − 0.04 × grit), capped at ×0.6, and the hero's morale cannot drop below 3 × grit. That gives levelling a second, visible meaning.

## Relationships

Each hero gets `bonds: { heroId, score }[]`, at most 4, highest kept.

- +1 per floor cleared together, +3 when one shielded the other, +4 when one called a retreat that saved the other, +5 for a boss kill together.
- At 10 they are **friends**: +3% power each when in the same party (cap +9% per hero), and their lines can name each other.
- At 25 they are **close**: the loyal and kin-guard protection applies between them even without those traits.
- If a friend dies, the survivor gets the Grieving flaw and a history beat, and the plaque names them.
- **Rivals** (phase 4): two of glory-hound, hothead and bold in a party pick up a rivalry score from competing first-door counts. Rivals get +4% loot and −4 morale per run together. Their lines needle each other.

Bonds cost a few bytes per hero and make the Keep delving parties you leave together for days become a little family, which suits an idle game.

## Lines: tag-based selection

### Shape

```ts
interface Line {
  id: string            // stable, for repeat-avoidance
  at: Situation         // 'supply' | 'extraction' | 'support' | 'retreat' | 'cope' | 'home'
                        // | 'clear' | 'boss' | 'injured' | 'mourn' | 'levelup' | 'quirk' | 'idle'
  when?: string[]       // tags that must be present, e.g. ['arch:greedy', 'floor:deep']
  not?: string[]        // tags that must be absent
  weight?: number       // default 1
  text: string          // slots: {name} {short} {friend} {floor} {item} {weather} {fallen} {[pool]}
}
```

Tags are built from the event: `arch:*`, `species:*`, `class:*`, `quirk:*`, `flaw:*`, `injury:*`, `scar:*`, `floor:1..8`, `floor:shallow|deep|under`, `boss`, `night`, `weather:*`, `season:*`, `morale:low|high`, `hp:low`, `hungry`, `solo`, `friend`, `rival`, `mourning`, `first:king`, and so on.

### Picking

1. Keep the lines whose situation matches, all of whose `when` tags are present and none of whose `not` tags are.
2. Score each as `weight × (1 + 0.6 × when.length)`, so a line written for this exact hero beats a generic one, but generic lines still come up.
3. Drop any of the hero's last 6 line ids.
4. Pick with the text RNG.

Every archetype keeps a generic line for every situation, and a test checks that, so the pick can never be empty. `{[pool]}` pulls from a small phrase pool (`[curse]`, `[food]`, `[rat-word]`) for light variety without writing whole lines.

This is the same idea as the condition-matched dialogue in Valve's games (Elan Ruskin's GDC 2012 talk on dynamic dialog) and Tracery-style phrase grammars. I'm confident both exist; check the details before citing them anywhere public.

### Sample lines

Conditional barks:

- `extraction`, `quirk:kinguard`, `friend`: "{friend} is behind me and staying there. Send someone or don't, but I'm not moving."
- `extraction`, `injury:limp`: "I can't outrun this floor on this knee. I'd like a better plan than running."
- `supply`, `quirk:brightkettle`, `hungry`: "We've told every joke we own. A meal would buy us new ones."
- `supply`, `arch:greedy`, `floor:deep`: "There's gloomsteel in the walls down here. Send oil and I'll bring you a wall."
- `retreat`, `flaw:stairsick`: "{floor} again. It has my number, and today it called it."
- `retreat`, `arch:cautious`, `night`: "Night down here is just night with teeth. Coming up."
- `cope`, `quirk:lampkeeper`: "No cart. I'll trim the wick and we'll go on half-lit."
- `home`, `mourning`: "I kept {fallen}'s lamp lit the whole way up. Somebody take it from me."
- `home`, `weather:snow`, `species:mirefolk`: "Snow. The street has turned into a cold marsh. I approve, mostly."
- `home`, `scar:rasp`, `weather:rain`: "Rain. Good for the chest. Don't laugh."
- `clear`, `boss`, `quirk:crownbitter`: "It's still wearing the crown. It's still looking at me."
- `levelup`, `arch:sunny`: "I feel taller. I'm not. Let me have this."
- `mourn`, `arch:hothead`: "Don't. I know. Get out of my way so I can go and be angry at a rat."
- `idle` (street), `species:corvi`, `quirk:shinyeye`: "That's not a coin in the gutter. I checked. Twice."

New intros (12 per species, sample):

- Goblin: "{name} came to the door holding a rat by the tail and asked if this was the guild that paid for those."
- Human: "{name} left a trade, a fiancé and a debt in that order, and will tell you about only one of them."
- Burrowkin: "{name} has a soup recipe for every floor of the Cellars, and has not been below the first."
- Corvi: "{name} owns nothing and knows where everything is."
- Mirefolk: "{name} hums to the drains. The drains, by all accounts, hum back."
- Stonebound: "{name} was a doorstep for a few decades and would like to try walking through doors instead."

## Story beats from run records

### The run record

Each party carries a `RunLog` while away: per floor, who led, who was hurt and how badly, who shielded whom, flares and how they were answered, courier arrivals, kit found, weather, night, food, and the retreat caller. It is about a dozen small entries per run and is dropped after `arriveHome`.

### Beats

At `arriveHome`, each beat rule is checked against the log. Matching beats are scored (rarity × drama × "not seen recently for this hero"), the top one or two are written to each involved hero's history, and the best one goes to the ledger as a moment, so it shows in the away recap.

| Beat | Fires when | Sample text |
| --- | --- | --- |
| Shielded | a kin-guard or loyal hero took a hit meant for a friend under a third hp | "{name} took the bite meant for {friend} on {floor}." |
| Borrowed breath | someone came home under 10% hp | "{name} came home from {floor} on a borrowed breath." |
| Called it | a retreat on a floor whose margin was under 0.5 | "{name} turned them around one landing before it went bad." |
| On empty | 3 or more floors without food | "They did {floor} on empty stomachs and came home talking about bread." |
| The runner | a runner arrived and the next floor cleared | "The runner reached {name} on {floor}. Nobody will say it was close." |
| Nemesis | retreated from the same floor 3 times | "{floor} has {name}'s number." |
| Payback | cleared a nemesis floor | "{name} finally walked past {floor} and did not look back." |
| First of the deep | first time anyone in the guild reached a floor | "{name} was the first of the guild to see {floor}." |
| Lantern home | a partymate died | "{name} carried {fallen}'s lantern home." |
| The find | a kit drop one tier above the floor | "{name} pulled a {item} out of the muck on {floor}." |
| Weather run | a full run in storm or snow | "They went down in a storm and came up in a worse one." |
| Clean sweep | 5 floors, no bruises | "Five floors and not a scratch. {name} will be insufferable." |

The other 28 rules follow the same shape. Beats also drive bonds (Shielded and Called it add bond score) and earn rules (Nemesis starts Stair-sick, Payback ends it). That loop is what turns separate systems into a story: a flaw starts in a bad run, the hero keeps going down, and a later run turns it into a virtue with a line that remembers why.

### History and epithets

History becomes structured: `{ beat, day, floor?, other?, text }`. Kept: 10 entries, with the origin (intro) and the single most dramatic beat pinned. Old saves' string entries are wrapped as `{ beat: 'legacy', text }`.

Epithets are derived from the record, not stored, and shown under the name on the hero card: "the Door-first" (most first-doors in the guild), "Kingbreaker", "Twice-returned", "of the Understreet", "the Unbitten" (20 runs without injury), and so on. Plaques for the dead use the pinned beat: "Lost on the Drowned Stacks. Carried Mott's lantern home, once."

## Overlap with other work

- **Gameplay and equipment** (kit tiers, Keep delving, bounties) also edits `src/sim/derive.ts` (`heroPower`, `partyReach`), `src/sim/advance.ts` (`grant`, `rollKitDrop` call), `src/sim/party.ts` (`arriveHome`, `kitOut`) and `src/data/balance.ts`. Shiny-eye, Bad eye and Shaky grip touch kit numbers. Phase 1 should start from a fresh `main` after that thread's open branch merges, and the channel refactor should land as its own small PR so both threads rebase onto it once.
- **Dungeon panel** (`src/render/dungeon/`) is presentation only and could show barks as speech bubbles over the watched party. It can read `hero.voice` and the run log; the sim stays unaware of it. Monster waves in `src/data/monsters.ts` give each floor a signature monster, which beat texts can name ("the sump eels") without the sim knowing about monsters.
- **UI** shows quirks as pills and history as a list in `src/ui/views.ts`. Rarity colours, flaw styling, epithets and a "how it turned" note on overcome flaws need the UI thread's conventions (navy and gold).

## Implementation plan

Each phase is one or two PRs, each green on test, lint, build and playtest.

**Phase 1: make what exists work (small).**
Text RNG split and the isolation test. Effects-as-data with the channel function and caps, with the 8 existing quirks and 4 injuries migrated and fixed as above. Grit's new job. Wire the unused supply and support barks and the species asides. The harness at small scale. Behaviour change is limited to the four flavour quirks and the injury fixes.

**Phase 2: the line library.**
Tag selection, repeat-avoidance, phrase pools. Migrate `BARKS` and `INTRO` into tagged lines. Write the expanded pools (AI-drafted, edited for voice, committed): 72 intros, about 900 barks, 36 asides. A coverage test that every archetype × situation has a generic line, and a report of tag combinations with no specific line.

**Phase 3: records, beats and the big trait catalogue.**
Expanded `hero.record`, `RunLog`, the 40 beat rules, structured history, epithets, plaques. The remaining quirks, flaws, injuries and scars with their earn rules. Full harness run and tuning. Shrine tending.

**Phase 4: relationships.**
Bonds, friends and close, grieving, rivals, bond-aware lines and beats. Speech bubbles in the dungeon panel, if the panel thread wants them.

## Decisions (George, 2026-12-10)

1. Flaws: yes.
2. Third trait slot: yes, it opens at level 6.
3. Shrine: it can heal lasting injuries fully, but only at higher shrine ranks. Built: the shrine has two levels, so level 1 turns a lasting injury into a scar and level 2 heals it fully.
4. Rivalries: yes, but lighthearted. Rivals tease and race each other (small loot and speed edge, banter lines). No morale penalty and no fights.
5. Everything here should show in the live dungeon panel. The sim exposes `party.chatter` (below) for that.

## Phase 1, as built

Branch `agent/claude-hero-stories`.

- `src/data/traits.ts`: quirks and injuries are effect lists on channels, with conditions, rarity and earn rules. `src/sim/traits.ts` reads them (`selfMul`, `selfAdd`, `partyMul`, `partyAdd`, `othersMul`), clamps by `TRAITS.caps` in `balance.ts`, and rolls quirks from earn rules. No sim code checks a quirk id any more.
- Line picks use `src/sim/textrng.ts`, a hash of the hero's seed, the time and the situation. A test rewrites every pool and checks the run is identical.
- The four flavour quirks work. Injuries do what their text says, and each also costs a point of grit. Grit, measured from 10, scales the chance of a lasting hurt (×0.6 to ×1.3) and keeps morale above `(grit − 8) × 3`.
- Supply and support flares use the archetype's own lines. Heroes coming home sometimes say their species aside.
- `party.chatter`: what heroes said on this run, newest last, at most 8, as `{ id, at, heroId, text, kind }`. Kinds today: flare, cope, retreat, home, quirk, injury, death, boss. Later phases add story, bond and rivalry. Words only; the sim never reads it.
- `npm run sim:traits [seeds] [hours]` prints each quirk's effect against the same seeds with no quirk. Vitest runs a 12-seed version and fails if a quirk moves a veteran party's value outside −12% to +15%.

What the first harness runs showed (60 seeds, 8 hours): every quirk lands within ±5% of control. On Keep delving, parties are limited by time on the stairs more than by power, so power and threat quirks barely show. That suits flavour-first traits, but it means "more power" quirks need harder content, or bigger numbers, before they feel different. Veteran trios fill most of their slots within 8 hours; Phase 3's larger catalogue and slower earn rates should spread that out.

## Phase 2, as built

- `src/sim/talk.ts` picks lines by tag. `tagsFor()` builds the tags (archetype, species, class, quirks, injuries, floor and band, night, weather, season, morale, hp, hungry, what the flare wants, solo or company, partymates' archetypes and species, green or veteran, whether the King is dead). Score is `weight × (1 + 0.6 × tags matched)`; a hero skips their last 6 lines (`hero.recentLines`, ids only).
- Lines live in `src/data/talk/` (`archetypes.ts`, `traits.ts`, `world.ts`) as `lines(situation, 'tag tag !tag', ...texts)`. `BARKS` in `lines.ts` stay the generic archetype lines. Situations: supply, extraction, support, retreat, cope, home, clear, boss, injured, quirk, levelup, mourn.
- Library: 465 lines (was 96) and 72 intros (was 12). Species asides moved into the library as home lines.
- Supply barks now match what the flare asks for (`want:food|potion|gear`), and most name it through `{ask}`.
- Each cleared floor adds one `clear` line to `party.chatter`; deaths add a `mourn` line from a survivor. Level-ups set the hero's voice.
- Tests: every archetype has a line in every situation alone or in company, no unfilled slots, no repeats within 6, quirk lines actually come up.

## Phase 3, as built

- **Run story.** Each party carries `party.story` (`RunStory` in `src/sim/types.ts`): floors cleared, hunger, bruises, lowest hp per hero, who shielded whom, runner timing, kit found, the retreat and its caller, deaths, first-ever floors, weather, nemesis and payback.
- **Beats.** `src/data/beats.ts` holds 17 beats with scores and texts; `src/sim/story.ts` picks each hero's best one at home, writes it to their history (now 10 lines), pins it if it scores 7 or more, and puts the run's best in the ledger and away recap. Plaques for the dead add the pinned line.
- **Nemesis.** Three retreats from the same floor start a nemesis; clearing it later is a Payback beat.
- **Catalogue.** 25 quirks (8 original, 17 new) and 9 flaws, earned on clear, retreat, injury, home or a partymate's death (`EarnRule.on`). Seven flaws turn into a virtue after a set number of game days with a run (`becomes.days`, counted once a day at home), in the same slot; the hero card counts down. Virtues need `TRAITS.quirkGapDays` (3) game days between them; flaws come when the bad thing happens. Both were first paced by floors; the gameplay thread's sim showed two Keep-delving parties clear about 700 floors a day, so pacing moved to game days. 8 lasting injuries (4 new: cracked ribs, bad eye, burned hand, night terrors), 8 scars.
- **Shrine tending.** `tendHero()` in `actions.ts`, a button on the hero card: level 1 leaves a scar (30 gold), level 2 heals fully (60 gold), plus half an hour of rest.
- **Epithets.** `src/sim/epithet.ts` derives a title from the record (Kingbreaker, Twice-returned, the Unbitten, of the Understreet...). Shown under the name.
- New channels: rest, xp, foodSave, retreatKeep; self-scope injuryTaken.

Harness (40 seeds, 6 hours, in `harness-phase3.txt`): nearly every trait lands within ±5% of control, which is about the seed noise at this size. Bright kettle (+4% to +7%) and Door-first (+3%) sit at the top of the common band. Two things to know when tuning: parties on Keep delving are limited by time on the stairs rather than power, so speed effects dominate; and slots fill within a few hours of Keep delving because floors come fast (about 15 an hour).

## Phase 4, as built

- `hero.ties`: `{ id, bond, rival }` for up to 5 other heroes. `src/sim/ties.ts` answers questions; `src/sim/bonds.ts` changes them. Numbers in `BONDS` in `balance.ts`.
- Bond: +1 per floor cleared together, +5 for the King, +3 for a shield, +2 for a retreat that got everyone home. Friends at 25: +3% power per friend in the party (cap +9%). Close at 60: they shield each other like a loyal hero would.
- Rivalry: +1 per floor for pairs of bold, glory-hound, hothead or greedy heroes. Rivals at 20: party loot ×1.04 and floor time ×0.97 while racing. No morale penalty. Lines are teasing, never mean.
- Grief: a partymate's death gives Grieving for certain if they were friends, otherwise at 30% of the usual chance.
- Lines: 46 more (`src/data/talk/ties.ts`), tagged `bond`, `close`, `rival`; `{friend}` names the friend or rival. New friendships, close friendships and rivalries go in the ledger, the hero's history, and `party.chatter` as kinds `bond` and `rivalry`. The hero card lists them.
