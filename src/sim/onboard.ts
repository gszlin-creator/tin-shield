import type { GameState } from './types'

/** One coach at a time. Safety stays on until the forge is lit and the lantern has been answered, if it asked. */
export function syncOnboard(state: GameState): void {
  if (state.onboard === 'name') return

  if (state.onboard === 'bell' && state.flags.bellDismissed) {
    if (state.flags.forgeStarted) {
      state.onboard = 'done'
      state.safeMode = false
    } else if (state.flags.returnedOnce) state.onboard = 'forge'
    else state.onboard = 'return'
    return
  }

  if (state.flags.forgeStarted) {
    state.onboard = 'done'
    state.safeMode = false
    return
  }
  if (
    state.flags.returnedOnce &&
    (state.onboard === 'flare' || state.onboard === 'send' || state.onboard === 'meet')
  ) {
    state.onboard = 'return'
  }
}

export function bellAskVisible(state: GameState): boolean {
  return state.flags.returnedOnce && state.flags.flareAnswered && !state.flags.bellDismissed && state.onboard !== 'name'
}
