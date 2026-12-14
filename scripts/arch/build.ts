// Bake the street's sculpted buildings into public/models/arch/<id>-<level>.bin.gz.
// Run: npm run arch:build   (vite-node scripts/arch/build.ts [id ...])
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { bakeBuilding } from './pipeline'
import { tree } from './tree'
import { barge } from './barge'
import { mill, wheel } from './mill'
import { alchemistYard, forgeYard, quayYard, tavernYard } from './yards'
import { square } from './square'
import type { Building } from './building'

const BUILDERS: Record<string, { levels: number[]; make: (level: number) => Building; res?: number }> = {
  // Foliage barely greedy-merges, so trees bake at the guide's minimum front-row density.
  tree: { levels: [1, 2, 3], make: tree, res: 64 },
  barge: { levels: [1], make: barge },
  mill: { levels: [1], make: mill, res: 64 },
  // Round rubble towers merge poorly; 64 keeps the gate near the other buildings' budget.
  'yard-tavern': { levels: [1], make: tavernYard },
  'yard-forge': { levels: [1], make: forgeYard },
  'yard-alchemist': { levels: [1], make: alchemistYard },
  wheel: { levels: [1], make: wheel, res: 64 },
  square: { levels: [1], make: () => square(), res: 64 },
  quay: { levels: [1], make: () => quayYard() },
  // The town walls at the street ends: 1 = left, 2 = right.
}

const only = process.argv.slice(2)
mkdirSync('public/models/arch', { recursive: true })
for (const [id, spec] of Object.entries(BUILDERS)) {
  if (only.length && !only.includes(id)) continue
  for (const level of spec.levels) {
    const baked = bakeBuilding(spec.make(level), spec.res)
    const header = new TextEncoder().encode(JSON.stringify({ res: baked.res, min: baked.min, quads: baked.quads.length / 8, atlasW: baked.atlasW, atlasH: baked.atlasH }))
    const pad = (4 - ((8 + header.length) % 4)) % 4
    const out = new Uint8Array(8 + header.length + pad + baked.quads.byteLength + baked.atlas.byteLength)
    out.set([0x41, 0x52, 0x43, 0x31])
    new DataView(out.buffer).setUint32(4, header.length + pad, true)
    out.set(header, 8)
    out.fill(0x20, 8 + header.length, 8 + header.length + pad)
    out.set(new Uint8Array(baked.quads.buffer), 8 + header.length + pad)
    out.set(baked.atlas, 8 + header.length + pad + baked.quads.byteLength)
    const gz = gzipSync(out, { level: 9 })
    writeFileSync(`public/models/arch/${id}-${level}.bin.gz`, gz)
    console.log(`${id}-${level}: ${baked.stats.faces} faces -> ${baked.stats.quads} quads (${baked.stats.quads * 2} triangles), atlas ${baked.atlasW}x${baked.atlasH}, ${(gz.length / 1024).toFixed(0)} kB gz, ${(baked.stats.ms / 1000).toFixed(1)} s`)
  }
}
