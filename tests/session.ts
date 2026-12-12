import type { On } from 'claude-code'
import { mock } from 'claude-code/testing'

export const ENGLISH_REPLY =
  'The tests pass now. I changed the parser so that it reads the header first and then the rows.'
export const SPANISH_REPLY =
  'Las pruebas pasan ahora. Cambié el analizador para que lea primero la cabecera y después las filas del archivo.'
export const GERMAN_REPLY =
  'Die Tests laufen jetzt durch. Ich habe den Parser geändert, damit er zuerst den Kopf und dann die Zeilen liest.'
export const FRENCH_REPLY =
  "Les tests passent maintenant. J'ai modifié l'analyseur pour qu'il lise d'abord l'en-tête puis les lignes du fichier."

export type Recorded = {
  /** The hidden context that reached the engine with each prompt, in order. */
  contexts: (readonly string[] | undefined)[]
  /** The prompts sent to the model by translate and explain, in order. */
  modelPrompts: string[]
  logLines: string[]
  /** The session's messages, newest last, as the `in` command reads them. */
  transcript: { role: 'user' | 'assistant'; text: string; toolUses: [] }[]
  /**
   * The dice. The plugin reads them from the clock: a prompt typed in the
   * first tenth of a second is a hit at any frequency above 0.1, and one typed
   * in the last tenth is a miss at any frequency below 0.9. The second picks
   * the language, so an even second picks the first of two languages.
   * Seconds must rise within a test.
   */
  hitAtSecond(second: number): Promise<void>
  missAtSecond(second: number): Promise<void>
}

/** Stands in for the engine beneath the plugin and records what reaches it. */
export function engineBeneath(on: On, modelAnswer: { isAnswered: boolean } & Record<string, unknown>): Recorded {
  const clock = mock.clock(on)
  const recorded: Recorded = {
    contexts: [],
    modelPrompts: [],
    logLines: [],
    transcript: [],
    hitAtSecond: second => clock.set(second * 1000 + 50),
    missAtSecond: second => clock.set(second * 1000 + 950),
  }
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'langwich' } }))
  on('ui.log', (_, e) => {
    recorded.logLines.push(e.text)
    return { value: undefined }
  })
  on('prompt.submit', (_, e) => {
    recorded.contexts.push(e.context)
    return { text: e.text, context: e.context }
  })
  on('session.messages', () => ({ value: recorded.transcript }) as never)
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('model.complete', (_, e) => {
    recorded.modelPrompts.push(JSON.stringify(e))
    return { value: modelAnswer } as never
  })
  return recorded
}

export const START = { cwd: '/', surface: 'terminal', isInteractive: true } as const

export function typed(text: string, runningTurnId?: string) {
  return { text, wait: false, origin: { kind: 'composer' }, ...(runningTurnId ? { turnId: runningTurnId } : {}) } as const
}

export function turnEnd(turnId: string, answer: string, extra: Record<string, unknown> = {}) {
  return { answer, durationMs: 1, isAborted: false, turnId, reason: 'answer', ...extra } as never
}

export function command(args: string) {
  return {
    command: 'langwich',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  } as const
}
