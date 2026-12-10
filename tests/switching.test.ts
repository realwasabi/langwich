import { expect, test } from 'claude-code/testing'

import {
  ENGLISH_REPLY, FRENCH_REPLY, GERMAN_REPLY, SPANISH_REPLY,
  engineBeneath, START, turnEnd, typed,
} from './session'

const ANSWER = { isAnswered: true, text: '', usage: {} }
const HALF = { options: { languages: ['Spanish'], frequency: 0.5, wordLimit: 60 } }

const longEnglishReply = Array(20).fill(ENGLISH_REPLY).join(' ')

test('a switch that meets a long English reply waits for the next short reply', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)

  await recorded.hitAtSecond(1); await $.prompt.submit(typed('plan the refactor'))
  expect(recorded.contexts[0]?.[0]).toContain('Spanish')
  await $.turn.complete(turnEnd('t1', longEnglishReply))

  await recorded.missAtSecond(2); await $.prompt.submit(typed('thanks'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
  await $.turn.complete(turnEnd('t2', SPANISH_REPLY))

  await recorded.missAtSecond(3); await $.prompt.submit(typed('next'))
  expect(recorded.contexts[2]).toBeUndefined()
})

test('a dice miss with nothing pending adds no context', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.missAtSecond(20); await $.prompt.submit(typed('hello'))
  expect(recorded.contexts).toEqual([undefined])
})

test('a hit while a request is pending keeps its language and adds no second request', { options: { languages: ['Spanish', 'German'], frequency: 1, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(2); await $.prompt.submit(typed('one'))
  expect(recorded.contexts[0]?.[0]).toContain('Spanish')
  await $.turn.complete(turnEnd('t1', ENGLISH_REPLY))

  await recorded.hitAtSecond(3); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
  await $.turn.complete(turnEnd('t2', SPANISH_REPLY))

  await recorded.hitAtSecond(5); await $.prompt.submit(typed('three'))
  expect(recorded.contexts[2]?.[0]).toContain('German')
})

test('turns the user did not type get no context and leave the request pending', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', ENGLISH_REPLY))

  for (const kind of ['task-notification', 'peer', 'scheduled-trigger', 'sdk'] as const) {
    await $.prompt.submit({ text: 'report', wait: false, origin: { kind } })
  }
  expect(recorded.contexts.slice(1)).toEqual([undefined, undefined, undefined, undefined])
  await $.turn.complete(turnEnd('t2', SPANISH_REPLY))
  await $.turn.complete(turnEnd('t3', SPANISH_REPLY, { agentId: 'agent-1' }))

  await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[5]?.[0]).toContain('Spanish')
})

test('an interrupted turn leaves the request pending', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY, { isAborted: true, reason: 'aborted' }))
  await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
})

test('a one-word reply in the language ends the request', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(10); await $.prompt.submit(typed('done?'))
  await $.turn.complete(turnEnd('t1', 'Hecho.'))
  await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]).toBeUndefined()
})

test('the end of a turn that was already running when the prompt was typed is ignored', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(10); await $.prompt.submit(typed('typed while working', 'running'))
  await $.turn.complete(turnEnd('running', SPANISH_REPLY))
  await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
})

test('code blocks do not count as prose', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(10); await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', `${ENGLISH_REPLY}\n\n\`\`\`text\n${SPANISH_REPLY}\n${GERMAN_REPLY}\n${FRENCH_REPLY}\n\`\`\``))
  await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
})

for (const [language, reply, endsRequest] of [
  ['English', ENGLISH_REPLY, false],
  ['Spanish', SPANISH_REPLY, true],
  ['German', GERMAN_REPLY, true],
  ['French', FRENCH_REPLY, true],
  ['German without umlauts', 'Die Tests laufen jetzt durch und der Parser liest den Kopf.', true],
  ['terse English', 'Fixed. All six tests pass now.', false],
  ['empty', '', false],
  ['code-only', '```sh\nnpm test\n```', false],
] as const) {
  test(`a ${language} reply to a switched prompt ${endsRequest ? 'ends the request' : 'leaves it pending'}`, HALF, async ($, on) => {
    const recorded = engineBeneath(on, ANSWER)
    await $.session.start(START)
    await recorded.hitAtSecond(10); await $.prompt.submit(typed('one'))
    await $.turn.complete(turnEnd('t1', reply))
    await recorded.missAtSecond(20); await $.prompt.submit(typed('two'))
    expect(recorded.contexts[1] === undefined).toBe(endsRequest)
  })
}

test('a subagent that finishes during a switched turn does not end the request', HALF, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(1); await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('agent-turn', SPANISH_REPLY, { agentId: 'agent-1' }))
  await $.turn.complete(turnEnd('t1', ENGLISH_REPLY))
  await recorded.missAtSecond(2); await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]?.[0]).toContain('Spanish')
})
