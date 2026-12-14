// npm run sim:traits [seeds] [hours]
// Prints what each quirk changes against the same seeds with no quirk.
import { traitTable, type HarnessOpts } from '../src/sim/harness'

const seeds = Number(process.argv[2] ?? 60)
const hours = Number(process.argv[3] ?? 8)
const pct = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}%`

for (const [label, opts] of [
  ['Fresh pair (level 1)', { seeds, hours, levels: 0, partySize: 2 }],
  ['Veteran trio (level 7)', { seeds, hours, levels: 6, partySize: 3 }],
] as [string, HarnessOpts][]) {
  const { control, rows } = traitTable(opts)
  console.log(`\n${label}: ${seeds} seeds x ${hours} h. Control: ${control.gold.toFixed(0)} gold, ${control.floors.toFixed(1)} floors, deepest ${control.deepest.toFixed(1)}, ${control.injuries.toFixed(2)} injuries, ${control.quirks.toFixed(2)} quirks earned`)
  console.log(`earned per party: ${Object.entries(control.held).map(([id, n]) => `${id} ${(n ?? 0).toFixed(2)}`).join(', ')}`)
  console.log('quirk          value    floors   injuries')
  for (const row of rows) {
    console.log(`${row.quirk.padEnd(14)} ${pct(row.gold).padStart(7)}  ${pct(row.floors).padStart(7)}  ${(row.injuries >= 0 ? '+' : '') + row.injuries.toFixed(2)}`)
  }
}
