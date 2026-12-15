// The hearth keeps a pennant for each workshop. The second expansion adds
// a gold hem. Paint on a fixed grid so the cloth stays crisp at panel scale.
export function furnish(panel: HTMLElement, rooms: number[]) {
  const hearth = panel.classList.contains('hearth')
  const level = rooms[Number(panel.dataset.job)]
  if (!hearth && !level) return
  const el = document.createElement('canvas')
  el.className = 'furnishings'
  el.width = 224
  el.height = 112
  const c = el.getContext('2d')!
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ink = '#20131b',
    brass = '#de9744',
    light = '#ffdf82'
  if (hearth) {
    // A woven runner under the idle pose.
    for (let row = 0; row < 13; row++) {
      const x = 68 - Math.floor(row * 0.75)
      const w = 216 - x * 2
      rect(ink, x - 2, 89 + row, w + 4, 2)
      rect(['#772738', brass, '#983335', '#b34938'][Math.min(row, 12 - row, 3)], x, 89 + row, w, 1)
      for (let j = 0; j < 4; j++)
        for (const side of [-1, 1])
          rect(j % 2 ? '#6d2631' : brass, 107 + side * (16 + 6 * j + Math.abs(6 - row)), 89 + row, 2, 1)
    }
    for (let n = 0; n < rooms.length; n++) {
      const x = 34 + n * 26,
        y = 5 + Math.round(Math.sin((n * Math.PI) / 6) * 8)
      rect(ink, x - 1, 0, 2, y)
      rect(brass, x, 0, 1, y)
      if (!rooms[n]) {
        rect(brass, x - 1, y, 3, 2)
        continue
      }
      for (let k = 0; k < 7; k++) {
        rect(ink, x - k, y, 1, 19 - k)
        rect(ink, x + k, y, 1, 19 - k)
        for (const side of [-1, 1]) {
          rect(
            ['#427889', '#6a813f', '#23667f', '#aa432a', '#9c6531', '#5e9145', '#80498a'][n],
            x + k * side,
            y + 2,
            1,
            15 - k,
          )
          rect(rooms[n] === 2 ? light : '#492533', x + k * side, y + 16 - k, 1, 1)
        }
      }
      rect(brass, x - 8, y, 17, 2)
      rect(light, x - 6, y, 10, 1)
      rect(light, x - 1, y + 6, 3, 5)
      rect(light, x - 2, y + 7, 5, 3)
    }
  } else {
    for (let k = 0; k < level; k++) {
      const x = 16 + 3 * k,
        y = 80 - 16 * k
      rect(ink, x - 1, y - 1, 24, 18)
      for (let n = 0; n < 4; n++) {
        rect('#603121', x, y + 4 * n, 22, 3)
        rect('#92512a', x, y + 4 * n, 22, 1)
      }
      for (let n = 0; n < 16; n++) rect('#ba7339', x + 3 + n, y + 15 - n, 3, 1)
      for (const u of [x, x + 19]) {
        rect('#a96330', u, y, 3, 16)
        rect(brass, u, y, 1, 15)
        for (const v of [y + 1, y + 13]) rect(light, u + 1, v, 1, 1)
      }
      rect(brass, x, y, 22, 1)
      rect('#301a20', x + 9, y, 5, 6)
      rect(brass, x + 10, y, 3, 5)
      rect(ink, x + 11, y + 2, 1, 2)
    }
  }
  panel.append(el)
}
