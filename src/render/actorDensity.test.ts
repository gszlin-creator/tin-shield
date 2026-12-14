import { expect, it } from 'vitest'
import { RENDER } from './config'

it('keeps the painted actor standard at the original 28 cells per unit', () => {
  const density = RENDER.kesh.characterPixels
  expect(density).toBe(28)
  expect(Math.round(RENDER.sculpt.height.goblin * density)).toBe(28)
  expect(Math.round(RENDER.sculpt.height.corvi * density)).toBe(39)
})
