export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter'
export type WeatherId = 'clear' | 'cloudy' | 'rain' | 'fog' | 'snow' | 'storm'

export const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter']

export const SEASON_INFO: Record<SeasonId, { name: string; note: string }> = {
  spring: { name: 'Spring', note: 'Recruits come cheaper, and the street smells like wet stone and yeast.' },
  summer: { name: 'Summer', note: 'A small market festival. Buyers pay a little more and stay later.' },
  autumn: { name: 'Autumn', note: 'Harvest week. Meals are cheaper and the larder fills faster.' },
  winter: { name: 'Winter', note: 'The tavern is busy. The Cellars are slick and pay the risk.' },
}

export const WEATHER_INFO: Record<WeatherId, { name: string; note: string }> = {
  clear: { name: 'Clear', note: 'A hard, bright sky. Couriers make good time.' },
  cloudy: { name: 'Cloudy', note: 'Low cloud on the old roofs. Nothing unkind.' },
  rain: { name: 'Rain', note: 'Couriers slow down. The tavern does better trade.' },
  fog: { name: 'Fog', note: 'The gate is a rumour until you are standing in it.' },
  snow: { name: 'Snow', note: 'Supply runs drag. Chimneys earn their keep.' },
  storm: { name: 'Storm', note: 'Nobody hurries a cart in this. The tavern is full.' },
}

/** Relative weights, rolled once each in-game dawn. */
export const WEATHER_WEIGHTS: Record<SeasonId, Record<WeatherId, number>> = {
  spring: { clear: 4, cloudy: 3, rain: 3, fog: 1, snow: 0, storm: 0 },
  summer: { clear: 5, cloudy: 2, rain: 2, fog: 0, snow: 0, storm: 1 },
  autumn: { clear: 2, cloudy: 3, rain: 3, fog: 2, snow: 0, storm: 1 },
  winter: { clear: 1, cloudy: 3, rain: 0, fog: 1, snow: 4, storm: 1 },
}
