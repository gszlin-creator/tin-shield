/**
 * Story beats: rules over a finished run (`RunStory` in src/sim/types.ts),
 * told when the party gets home. The sim decides which beats happened; the
 * words are picked with the text RNG, never the sim RNG.
 * Slots: {name} {short} {friend} {fallen} {floor} {item}.
 */
export type BeatId =
  | 'kingfall'
  | 'lastbell'
  | 'sluice'
  | 'lantern'
  | 'shielded'
  | 'saved'
  | 'breath'
  | 'calledit'
  | 'payback'
  | 'nemesis'
  | 'firstdeep'
  | 'cleansweep'
  | 'thefind'
  | 'runner'
  | 'onempty'
  | 'rough'
  | 'solo'
  | 'longhaul'
  | 'firstrun'

export interface BeatDef {
  id: BeatId
  /** Higher is more dramatic; the hero keeps their best beat of the run. */
  score: number
  texts: string[]
}

export const BEATS: Record<BeatId, BeatDef> = {
  kingfall: {
    id: 'kingfall',
    score: 10,
    texts: ['Stood over the Cellar King on {floor}.', 'Was there when the King fell.', 'Saw the crown come off the King.'],
  },
  lastbell: {
    id: 'lastbell',
    score: 10,
    texts: ['Heard the last note of the Abbess’s bell.', 'Watched the river drop below the Chapel windows.'],
  },
  sluice: {
    id: 'sluice',
    score: 10,
    texts: ['Helped Rue turn the orchard sluice.', 'Saw the first clear water run through Rue’s garden.'],
  },
  lantern: {
    id: 'lantern',
    score: 11,
    texts: ['Carried {fallen}’s lantern home from {floor}.', 'Came home without {fallen}, and has not said much since.', 'Was the last to see {fallen}, on {floor}.'],
  },
  shielded: {
    id: 'shielded',
    score: 8,
    texts: ['Took the bite meant for {friend} on {floor}.', 'Stepped in front of {friend} on {floor}, without a word.'],
  },
  saved: {
    id: 'saved',
    score: 6,
    texts: ['{friend} took a hit for them on {floor}. They have not stopped saying thank you.', 'Owes {friend} one, from {floor}.'],
  },
  breath: {
    id: 'breath',
    score: 7,
    texts: ['Came home from {floor} on a borrowed breath.', 'Nearly stayed on {floor}. Did not.'],
  },
  calledit: {
    id: 'calledit',
    score: 6,
    texts: ['Turned the party around on {floor}, one landing before it went bad.', 'Called the retreat on {floor}. Everyone came home because of it.'],
  },
  payback: {
    id: 'payback',
    score: 9,
    texts: ['Finally walked past {floor}, and did not look back.', 'Beat {floor} at last.'],
  },
  nemesis: {
    id: 'nemesis',
    score: 5,
    texts: ['{floor} has their number. Three times now.', 'Turned back on {floor} again. It is getting personal.'],
  },
  firstdeep: {
    id: 'firstdeep',
    score: 7,
    texts: ['Was the first of the guild to see {floor}.', 'Went where nobody from the street had been: {floor}.'],
  },
  cleansweep: {
    id: 'cleansweep',
    score: 5,
    texts: ['Five floors and not a scratch. Insufferable about it.', 'A clean run: floor after floor, nobody hurt.'],
  },
  thefind: {
    id: 'thefind',
    score: 4,
    texts: ['Pulled a {item} out of the muck on {floor}.', 'Found a {item} on {floor}, and will tell you about it.'],
  },
  runner: {
    id: 'runner',
    score: 4,
    texts: ['A runner reached them on {floor} just in time. Nobody says it was close.', 'Bought the runner a drink after {floor}.'],
  },
  onempty: {
    id: 'onempty',
    score: 4,
    texts: ['Did three floors on an empty stomach and came home talking about bread.', 'Went hungry below the street and did not complain. Much.'],
  },
  rough: {
    id: 'rough',
    score: 3,
    texts: ['Went down in foul weather and came up in worse.', 'Delved through a storm day, as if the Cellars were not wet enough.'],
  },
  solo: {
    id: 'solo',
    score: 4,
    texts: ['Went down alone and cleared {floor} with only the lamp for company.', 'A solo run to {floor}. The lamp did not help much.'],
  },
  longhaul: {
    id: 'longhaul',
    score: 3,
    texts: ['Walked every flight to the Old Gate and back.', 'Did the whole stair, top to bottom.'],
  },
  firstrun: {
    id: 'firstrun',
    score: 2,
    texts: ['Came home from their first run, and could not stop talking.', 'First trip down the stair. Still shaking, a bit.'],
  },
}

/** Beats at or above this score become the hero's pinned story, if it beats the one they have. */
export const PIN_SCORE = 7
