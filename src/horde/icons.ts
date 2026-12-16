const glyphs: Record<string, string> = {
  tribe: 'M2 9L1 4l6 3 5-3 5 3 6-3-1 5-3 3v4l-7 5-7-5v-4zM7 11l3 1m4 0 3-1m-8 5h6',
  den: 'M2 21V10L12 3l10 7v11H2M8 21v-6a4 4 0 0 1 8 0v6',
  pick: 'M4 4l16 16M4 15Q6 4 19 3L8 10z',
  tree: 'M12 2L4 12h4l-5 6h18l-5-6h4zM12 18v4',
  fish: 'M2 7l6 5-6 5zM8 12Q14 2 22 12Q14 22 8 12M17 11v1',
  hammer: 'M3 18L14 7l3 3L6 21zM10 4l4-2 8 8-4 3z',
  pot: 'M4 11h16l-2 9H6zM2 11h20M8 7V4m4 3V3m4 4V4',
  star: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  coin: 'M12 2a10 10 0 1 1-0.01 0M12 7l4 5-4 5-4-5z',
  crest: 'M12 2L3 5v8q1 6 9 9 8-3 9-9V5z M12 6v11M7 10h10',
  trail: 'M3 20l5-11 4 6 4-9 6 14H3M8 9V3h5l-1 2 1 2H8',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1',
  lamp: 'M9 5V3h6v2M5 9l4-4h6l4 4H5l2 10h10l2-10M6 21h12M12 13v3',
  heart: 'M12 21 3 12C-2 4 7 1 12 7c5-6 14-3 9 5z',
  oil: 'M9 3h6m-5 0v6l-5 7q-2 5 3 5h8q5 0 3-5l-5-7V3M7 14h10',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  pin: 'M12 22S4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M9 9a3 3 0 0 0 6 0 3 3 0 0 0-6 0',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  lock: 'M5 10h14v11H5zM8 10V6a4 4 0 1 1 8 0v4',
  check: 'M4 12l5 5L20 6',
}
export function icon(name: string) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    glyphs[name] +
    '"/></svg>'
  )
}
