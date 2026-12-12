import { expect, test } from 'claude-code/testing'

import { engineBeneath, START, typed } from './session'

const ANSWER = { isAnswered: true, text: '', usage: {} }

test('a hit asks for a reply in the language within the word limit', { options: { languages: ['Spanish'], frequency: 0.2, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(1)
  await $.prompt.submit(typed('hello'))
  expect(recorded.contexts[0]?.[0]).toContain('Spanish')
  expect(recorded.contexts[0]?.[0]).toContain('at most 60 words')
  expect(recorded.logLines).toEqual([])
})

test('a language list with only blank entries turns the plugin off and says so once', { options: { languages: ['  '], frequency: 1, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await $.prompt.submit(typed('hello'))
  expect(recorded.contexts).toEqual([undefined])
  expect(recorded.logLines.length).toBe(1)
  expect(recorded.logLines[0]).toContain('"languages"')
})

test('frequency 0 is valid and never asks for a switch', { options: { languages: ['Spanish'], frequency: 0, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(1)
  await $.prompt.submit(typed('hello'))
  expect(recorded.contexts).toEqual([undefined])
  expect(recorded.logLines).toEqual([])
})

test('languages saved as one line are read as separate languages', { options: { languages: 'french portuguese spanish' as never, frequency: 1, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(1); await $.prompt.submit(typed('one'))
  expect(recorded.contexts[0]?.[0]).toContain('learning portuguese.')
  expect(recorded.logLines).toEqual([])
})

test('commas in a one-line list keep a language name with a space whole', { options: { languages: 'Brazilian Portuguese, Spanish' as never, frequency: 1, wordLimit: 60 } }, async ($, on) => {
  const recorded = engineBeneath(on, ANSWER)
  await $.session.start(START)
  await recorded.hitAtSecond(0); await $.prompt.submit(typed('one'))
  expect(recorded.contexts[0]?.[0]).toContain('learning Brazilian Portuguese.')
})
