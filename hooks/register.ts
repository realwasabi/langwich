import type { CommandRunResult, ModelCompleteRequest, Register } from 'claude-code'

import { explanationRequest, translationIntoRequest, translationRequest } from './aside'
import { readSettings } from './settings'
import {
  createSwitchingState,
  keepTranslation,
  onMainTurnComplete,
  onTypedPrompt,
  turnOff,
  turnOn,
} from './switching'

const COMMAND = 'langwich'
const USAGE = 'Usage: /langwich in <language> | /langwich en | /langwich explain [phrase or question] | /langwich off | /langwich on'
const NOTHING_YET = 'No reply in another language in this session yet.'
const NO_REPLY_YET = 'No reply in this session yet.'
const NEWEST_MESSAGES_TO_SEARCH = 50

// The model still sees that the command was typed, without its output. Left
// alone, it takes that for a request that failed and answers it.
const NOTE_FOR_THE_MODEL =
  'The user ran /langwich, a language practice command. The plugin showed its output to the user directly, and that output is not part of this conversation. Nothing was asked of you: do not reply to the command, do not translate or explain your last message, and do not mention this note.'

function displayOnly(text: string): CommandRunResult {
  return { text, isTextDisplayOnly: true, context: [NOTE_FOR_THE_MODEL] }
}

function noAnswer(reason: string): CommandRunResult {
  return displayOnly(`langwich got no answer from the model (${reason}).`)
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
      description: 'Show the last reply in a language you name, translate or explain a reply written in another language, or turn language practice off and on',
    })
    return next(e)
  })

  if (settings === undefined) return

  const state = createSwitchingState()
  const englishUnderReply = new Map<string, string>()

  on('prompt.submit', async ($, e, next) => {
    if (e.origin.kind !== 'composer' || e.command?.name === COMMAND) return next(e)
    const instruction = onTypedPrompt(state, settings, e.text, e.turnId, await $.clock.now())
    if (instruction === undefined) return next(e)
    return next({ ...e, context: [...(e.context ?? []), instruction] })
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const kept = onMainTurnComplete(state, e)
    const answer = await next(e)
    if (kept === undefined || !settings.showEnglish) return answer

    const translation = await $.model.complete(translationRequest(kept))
    if (!translation.isAnswered) {
      $.ui.log(`langwich got no English for this reply from the model (${translation.reason}).`)
      return answer
    }
    englishUnderReply.set(kept.reply.trim(), translation.text)
    $.ui.invalidate('ui.render')
    return answer
  })

  // A rewrite here changes what is drawn and leaves the stored message alone,
  // so the English stays out of the conversation.
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    const english = englishUnderReply.get(e.props.text.trim())
    if (english === undefined) return next(e)
    return next({ ...e, props: { ...e.props, text: `${e.props.text}\n\n---\n\n${english}` } })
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
    if (action === 'in') {
      const language = rest.join(' ')
      if (language === '') return displayOnly(USAGE)
      // Read from the transcript, which a plugin reload or a resumed session keeps.
      const newest = await $.session.messages({ last: NEWEST_MESSAGES_TO_SEARCH })
      if ('deny' in newest) return displayOnly(`langwich could not read the session (${newest.deny}).`)
      const reply = newest.findLast(message => message.role === 'assistant' && message.text.trim() !== '')?.text
      if (reply === undefined) return displayOnly(NO_REPLY_YET)
      const result = await $.model.complete(translationIntoRequest(reply, language))
      if (!result.isAnswered) return noAnswer(result.reason)
      keepTranslation(state, result.text, reply)
      return displayOnly(result.text)
    }
    if (action !== 'en' && action !== 'explain') return displayOnly(USAGE)

    const stored = state.lastOtherLanguageReply
    if (stored === undefined) return displayOnly(NOTHING_YET)

    const request: ModelCompleteRequest =
      action === 'en' ? translationRequest(stored) : explanationRequest(stored, rest.join(' '))
    const result = await $.model.complete(request)
    if (!result.isAnswered) return noAnswer(result.reason)
    return displayOnly(result.text)
  })
}
