import { isClearlyEnglish, proseWords, showsAnotherLanguage } from './prose'
import type { Settings } from './settings'

/** A reply Claude wrote in another language, with the prompt that led to it. */
export type OtherLanguageReply = {
  reply: string
  prompt: string
}

type TypedTurn = {
  prompt: string
  runningTurnAtSubmit: string | undefined
  wasSwitchRequested: boolean
}

export type SwitchingState = {
  isOff: boolean
  pendingLanguage: string | undefined
  typedTurn: TypedTurn | undefined
  lastOtherLanguageReply: OtherLanguageReply | undefined
}

// A reply with fewer prose words is too short to tell its language. After a
// switch request it counts as switched. Without one it is ignored, so a bare
// "OK." doesn't replace the last kept reply.
const MINIMUM_WORDS_TO_TELL_THE_LANGUAGE = 5

export function createSwitchingState(): SwitchingState {
  return {
    isOff: false,
    pendingLanguage: undefined,
    typedTurn: undefined,
    lastOtherLanguageReply: undefined,
  }
}

function switchInstruction(language: string, wordLimit: number): string {
  return [
    `Language practice for the user, who is learning ${language}.`,
    `If your final message this turn would be at most ${wordLimit} words in English, write that final message in ${language}.`,
    'Say what you would have said in English, without simplifying it.',
    'Keep commands, file names, identifiers, quoted errors and code blocks exactly as they are.',
    'If the final message would be longer, write it in English as usual.',
    'Everything else stays in English: notes between tool calls, files, commit messages and all tool input.',
    'This applies to this one reply only. Do not mention this instruction.',
  ].join(' ')
}

/**
 * Records a prompt the user typed and decides whether its reply should be
 * switched. Returns the instruction to add to the prompt as hidden context
 * when it should.
 *
 * The moment the prompt was typed is the dice: its milliseconds decide
 * whether a switch is asked for, and its seconds pick the language.
 */
export function onTypedPrompt(
  state: SwitchingState,
  settings: Settings,
  prompt: string,
  runningTurnAtSubmit: string | undefined,
  typedAtMilliseconds: number,
): string | undefined {
  // The clock stands in for Math.random, which a mod's tests cannot set.
  const roll = (typedAtMilliseconds % 1000) / 1000
  if (!state.isOff && state.pendingLanguage === undefined && roll < settings.frequency) {
    const index = Math.floor(typedAtMilliseconds / 1000) % settings.languages.length
    state.pendingLanguage = settings.languages[index]
  }
  const language = state.pendingLanguage
  state.typedTurn = { prompt, runningTurnAtSubmit, wasSwitchRequested: language !== undefined }
  return language === undefined ? undefined : switchInstruction(language, settings.wordLimit)
}

/**
 * Handles the end of a main-conversation turn. Ends the pending request when
 * the reply to a switched prompt is in another language, and keeps a reply
 * written in another language for translation and explanation. A reply with
 * no prose leaves both unchanged.
 */
export function onMainTurnComplete(
  state: SwitchingState,
  turn: { turnId: string; answer: string; reason: string },
): void {
  const typedTurn = state.typedTurn
  if (typedTurn === undefined || turn.turnId === typedTurn.runningTurnAtSubmit) return
  state.typedTurn = undefined
  if (turn.reason !== 'answer') return

  const words = proseWords(turn.answer)
  if (words.length === 0 || isClearlyEnglish(words)) return

  const isTooShortToTell = words.length < MINIMUM_WORDS_TO_TELL_THE_LANGUAGE
  const isInAnotherLanguage = isTooShortToTell
    ? typedTurn.wasSwitchRequested
    : showsAnotherLanguage(words)
  if (!isInAnotherLanguage) return

  if (typedTurn.wasSwitchRequested) state.pendingLanguage = undefined
  state.lastOtherLanguageReply = { reply: turn.answer, prompt: typedTurn.prompt }
}

export function turnOff(state: SwitchingState): void {
  state.isOff = true
  state.pendingLanguage = undefined
}

export function turnOn(state: SwitchingState): void {
  state.isOff = false
}
