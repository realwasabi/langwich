import type { ModelCompleteRequest } from 'claude-code'

import type { OtherLanguageReply } from './switching'

const ASIDE_MODEL = 'sonnet'

function replyInContext(stored: OtherLanguageReply): string {
  const source =
    stored.cameFrom === 'prompt'
      ? [
          'The user asked an assistant this while working:',
          '<prompt>',
          stored.sourceText,
          '</prompt>',
          'The assistant answered in a language the user is learning:',
        ]
      : [
          'An assistant wrote this to the user while working:',
          '<original>',
          stored.sourceText,
          '</original>',
          'The user asked to see it in a language they are learning:',
        ]
  return [...source, '<reply>', stored.reply, '</reply>'].join('\n')
}

/** The model request that translates a kept reply into English. */
export function translationRequest(stored: OtherLanguageReply): ModelCompleteRequest {
  return {
    model: ASIDE_MODEL,
    system:
      'You translate for a language learner. Give a faithful English translation of the reply and nothing else. Keep commands, file names, identifiers and code exactly as they are.',
    prompt: `${replyInContext(stored)}\n\nTranslate the reply into English.`,
  }
}

/** The model request that explains a kept reply, or one phrase or question about it. */
export function explanationRequest(stored: OtherLanguageReply, question: string): ModelCompleteRequest {
  const task =
    question === ''
      ? 'Explain the reply to the learner: what it means, the grammar worth noticing, and why these words were chosen.'
      : `The learner asks about the reply: ${question}\nAnswer that, and refer to the rest of the reply where it helps.`
  return {
    model: ASIDE_MODEL,
    system:
      'You are a language teacher. Start with one line that says which language the reply is in. Then explain in English, briefly and concretely, quoting the words you explain. Cover meaning, grammar and word choice. Do not comment on the technical work itself.',
    prompt: `${replyInContext(stored)}\n\n${task}`,
    maxTokens: 1500,
  }
}

/** The model request that puts a reply into a language the user named. */
export function translationIntoRequest(reply: string, language: string): ModelCompleteRequest {
  return {
    model: ASIDE_MODEL,
    system:
      'You translate for a language learner. Give a faithful translation of the reply into the language asked for and nothing else. Keep commands, file names, identifiers and code exactly as they are.',
    prompt: `An assistant wrote this reply to the user:\n<reply>\n${reply}\n</reply>\n\nTranslate the reply into ${language}.`,
  }
}
