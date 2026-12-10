import type { CommandRunResult, ModelCompleteRequest, Register } from 'claude-code'

import { explanationRequest, translationRequest } from './aside'
import { readSettings } from './settings'
import {
  createSwitchingState,
  onMainTurnComplete,
  onTypedPrompt,
  turnOff,
  turnOn,
} from './switching'

const COMMAND = 'langwich'
const USAGE = 'Usage: /langwich en | /langwich explain [phrase or question] | /langwich off | /langwich on'
const NOTHING_YET = 'No reply in another language in this session yet.'

function displayOnly(text: string): CommandRunResult {
  return { text, isTextDisplayOnly: true }
}

export const register: Register = (on, options) => {
  const settings = readSettings(options)

  on('session.start', async ($, e, next) => {
    if (settings === undefined) {
      $.ui.log('langwich is off: the "languages" setting lists no language.')
      return next(e)
    }
    await $.command.register({
      name: COMMAND,
      description: 'Translate or explain the last reply written in another language, or turn language practice off and on',
    })
    return next(e)
  })

  if (settings === undefined) return

  const state = createSwitchingState()

  on('prompt.submit', async ($, e, next) => {
    if (e.origin.kind !== 'composer' || e.command?.name === COMMAND) return next(e)
    const instruction = onTypedPrompt(state, settings, e.text, e.turnId, await $.clock.now())
    if (instruction === undefined) return next(e)
    return next({ ...e, context: [...(e.context ?? []), instruction] })
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) onMainTurnComplete(state, e)
    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const [action = '', ...rest] = e.args.trim().split(/\s+/)

    if (action === 'off') {
      turnOff(state)
      return displayOnly('Language practice is off for this session.')
    }
    if (action === 'on') {
      turnOn(state)
      return displayOnly('Language practice is on.')
    }
    if (action !== 'en' && action !== 'explain') return displayOnly(USAGE)

    const stored = state.lastOtherLanguageReply
    if (stored === undefined) return displayOnly(NOTHING_YET)

    const request: ModelCompleteRequest =
      action === 'en' ? translationRequest(stored) : explanationRequest(stored, rest.join(' '))
    const result = await $.model.complete(request)
    if (!result.isAnswered) return displayOnly(`langwich got no answer from the model (${result.reason}).`)
    return displayOnly(result.text)
  })
}
