import { expect, test } from 'claude-code/testing'

import { ENGLISH_REPLY, SPANISH_REPLY, command, engineBeneath, START, turnEnd, typed } from './session'

const ANSWER = { isAnswered: true, text: 'The tests pass now.', usage: {} }
const ALWAYS = { options: { languages: ['Spanish'], frequency: 1, wordLimit: 60 } }
const REPLY_ROW = { plugin: 'langwich', surface: 'terminal', component: 'AssistantMessage' } as const
const NEVER = { options: { languages: ['Spanish'], frequency: 0, wordLimit: 60 } }

test('en translates the last switched reply and shows it to the user only', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('do the tests pass?'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))

  const result = await $.command.run(command('en'))
  expect(result.text).toBe('The tests pass now.')
  expect(result.isTextDisplayOnly).toBe(true)
  expect(result.context?.[0]).toContain('Nothing was asked of you')
  expect(recorded.modelPrompts.length).toBe(1)
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
  expect(recorded.modelPrompts[0]).toContain('do the tests pass?')
})

test('explain asks about the whole reply, or about the phrase given', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('do the tests pass?'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))

  expect((await $.command.run(command('explain'))).isTextDisplayOnly).toBe(true)
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
  expect(recorded.modelPrompts[0]).toContain('Explain the reply')
  expect(recorded.modelPrompts[0]).toContain('says which language the reply is in')

  await $.command.run(command('explain why lea and not lee?'))
  expect(recorded.modelPrompts[1]).toContain('why lea and not lee?')
  expect(recorded.modelPrompts[1]).toContain('Las pruebas pasan ahora')
})

test('en and explain say so when no reply was in another language, without a model call', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', ENGLISH_REPLY))

  for (const action of ['en', 'explain']) {
    const result = await $.command.run(command(action))
    expect(result.text).toContain('No reply in another language')
    expect(result.isTextDisplayOnly).toBe(true)
  }
  expect(recorded.modelPrompts).toEqual([])
})

test('a reply in another language that nobody asked for can be translated', NEVER, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('¿pasan las pruebas?'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))
  await $.prompt.submit(typed('gracias'))
  await $.turn.complete(turnEnd('t2', 'De nada.'))

  expect((await $.command.run(command('en'))).text).toBe('The tests pass now.')
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
  expect(recorded.contexts).toEqual([undefined, undefined])
})

test('a failed model call is reported and the reply stays available', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, { isAnswered: false, reason: 'api-error', status: 529 })
  await $.session.start(START)
  await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))

  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await $.command.run(command('en'))
    expect(result.text).toContain('api-error')
    expect(result.isTextDisplayOnly).toBe(true)
  }
  expect(recorded.modelPrompts.length).toBe(2)
})

test('off drops the pending request and stops switching until on', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('one'))
  await $.turn.complete(turnEnd('t1', ENGLISH_REPLY))

  expect((await $.command.run(command('off'))).isTextDisplayOnly).toBe(true)
  await $.prompt.submit(typed('two'))
  expect(recorded.contexts[1]).toBeUndefined()

  await $.command.run(command('on'))
  await $.prompt.submit(typed('three'))
  expect(recorded.contexts[2]?.[0]).toContain('Spanish')
})

test('an unknown action shows the usage line', ALWAYS, async ($, on) => {
  engineBeneath(on, ANSWER)
  await $.session.start(START)
  const result = await $.command.run(command('translate'))
  expect(result.text).toContain('/langwich en')
  expect(result.isTextDisplayOnly).toBe(true)
})

test('a terse English reply or an empty one does not replace the kept reply', NEVER, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('uno'))
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))
  await $.prompt.submit(typed('two'))
  await $.turn.complete(turnEnd('t2', 'Fixed. All six tests pass now.'))
  await $.prompt.submit(typed('three'))
  await $.turn.complete(turnEnd('t3', ''))

  await $.command.run(command('en'))
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
})

test('typing the command during a switched turn neither rolls the dice nor hides that turn\'s reply', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('do the tests pass?'))
  await $.prompt.submit({ ...typed('/langwich en', 't1'), command: { name: 'langwich', args: 'en' } })
  expect(recorded.contexts[1]).toBeUndefined()
  await $.turn.complete(turnEnd('t1', SPANISH_REPLY))

  await $.command.run(command('en'))
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
})

test('the switch instruction is added after context that is already on the prompt', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit({ ...typed('hello'), context: ['from another plugin'] })
  expect(recorded.contexts[0]?.[0]).toBe('from another plugin')
  expect(recorded.contexts[0]?.[1]).toContain('Spanish')
})

test('in shows the last reply in the language named, to the user only, and explain then works on it', NEVER, async ($, on) => {
  const recorded = engineBeneath(on, { isAnswered: true, text: 'Les tests passent maintenant.', usage: {} })
  await $.session.start(START)
  expect((await $.command.run(command('in French'))).text).toContain('No reply in this session yet')
  // The plugin kept nothing from these: a reload or a resume starts it fresh,
  // and the reply is still in the session.
  recorded.transcript.push(
    { role: 'user', text: 'do the tests pass?', toolUses: [] },
    { role: 'assistant', text: ENGLISH_REPLY, toolUses: [] },
    { role: 'assistant', text: '', toolUses: [] },
    { role: 'user', text: '/langwich in French', toolUses: [] },
  )

  const shown = await $.command.run(command('in French'))
  expect(shown.text).toBe('Les tests passent maintenant.')
  expect(shown.isTextDisplayOnly).toBe(true)
  expect(recorded.modelPrompts[0]).toContain('The tests pass now.')
  expect(recorded.modelPrompts[0]).toContain('into French')

  await $.command.run(command('explain'))
  expect(recorded.modelPrompts[1]).toContain('Les tests passent maintenant.')
  expect(recorded.modelPrompts[1]).toContain('An assistant wrote this to the user')
  expect((await $.command.run(command('in'))).text).toContain('/langwich in <language>')
})

test('with the setting on, the English is shown under a switched reply and no command is needed', { options: { ...ALWAYS.options, showEnglish: true } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  const drawn: string[] = []
  on('ui.render', (_, e) => {
    drawn.push((e.props as { text: string }).text)
    return { type: 'Text', props: {}, children: [] } as never
  })
  await $.session.start(START)
  await $.prompt.submit(typed('do the tests pass?'))

  expect((await $.turn.complete(turnEnd('t1', SPANISH_REPLY))).text).toBe(SPANISH_REPLY)
  expect(recorded.modelPrompts[0]).toContain('Las pruebas pasan ahora')
  const row = await $.ui.mount({ ...REPLY_ROW, props: { text: SPANISH_REPLY, isFirstOfReply: true } })
  expect(drawn).toEqual([`${SPANISH_REPLY}\n\n---\n\nThe tests pass now.`])
  await row.unmount()

  await $.prompt.submit(typed('and the linter?'))
  expect((await $.turn.complete(turnEnd('t2', ENGLISH_REPLY))).text).toBe(ENGLISH_REPLY)
  expect(recorded.modelPrompts.length).toBe(1)
})

test('with the setting off, a switched reply is shown alone and no model call is made', ALWAYS, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('do the tests pass?'))

  expect((await $.turn.complete(turnEnd('t1', SPANISH_REPLY))).text).toBe(SPANISH_REPLY)
  expect(recorded.modelPrompts.length).toBe(0)
})
