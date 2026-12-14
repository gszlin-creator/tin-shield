import { describe, expect, it } from 'vitest'
import { cropVox, encodeVox, meshVox, parseVox } from './vox'

describe('vox', () => {
  it('round-trips a single voxel into six faces', () => {
    const palette = new Uint8Array(256 * 4)
    palette[4] = 200
    palette[5] = 80
    palette[6] = 40
    palette[7] = 255
    const file = encodeVox(2, 2, 2, [[1, 0, 1, 1]], palette)
    const model = parseVox(file)
    expect(model.size).toEqual([2, 2, 2])
    expect(model.grid[1 + 1 * 2 + 0 * 4]).toBe(1)
    expect(model.palette[4]).toBe(200)
    const mesh = meshVox(model)
    expect(mesh.solid.indices.length / 6).toBe(6)
  })

  it('crops a part out by a z-up box and leaves the rest', () => {
    const palette = new Uint8Array(256 * 4)
    const file = encodeVox(2, 1, 2, [[0, 0, 0, 1], [0, 0, 1, 2]], palette)
    const model = parseVox(file)
    const top = cropVox(model, [0, 0, 1, 2, 1, 2])
    const rest = cropVox(model, null, [[0, 0, 1, 2, 1, 2]])
    expect(top.grid.filter(Boolean)).toEqual(Uint8Array.from([2]))
    expect(rest.grid.filter(Boolean)).toEqual(Uint8Array.from([1]))
  })
})
