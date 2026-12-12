# How langwich works

langwich is a Claude Code mod: TypeScript that runs inside Claude Code and hooks its events. It has no server, no saved files and no dependencies. Everything it remembers is in memory for one session.

## Files

| File | What it does |
|---|---|
| `.claude-plugin/plugin.json` | The manifest and the four settings (`languages`, `frequency`, `wordLimit`, `showEnglish`). |
| `hooks/register.ts` | Wires the hooks and the `/langwich` command. |
| `hooks/settings.ts` | Turns the saved options into settings. |
| `hooks/switching.ts` | Decides when to ask for a switched reply and tracks what came back. |
| `hooks/prose.ts` | Tells whether a reply is English or another language. |
| `hooks/aside.ts` | Builds the model requests for `en`, `explain` and `in`. |
| `tests/` | Tests that run the hooks through Claude Code's test kit. |

## Events

The plugin hooks five events.

- `session.start` registers the `/langwich` command. If no language is set, it logs one line and the plugin does nothing else.
- `prompt.submit` runs on every prompt. The plugin acts only when you typed the prompt in the terminal and it isn't a `/langwich` command.
- `turn.complete` runs when a turn ends. The plugin acts only on turns of the main conversation, never a subagent's.
- `command.run` answers `/langwich`.
- `ui.render` on `AssistantMessage` draws the English under a reply when the `showEnglish` setting is on.

## Asking for a switch

When you type a prompt, the plugin reads the clock. The milliseconds part is the dice: below `frequency × 1000` is a hit. The seconds pick the language from your list. The clock stands in for `Math.random`, which a mod's tests can't set.

On a hit the plugin stores the language as the pending request. While a request is pending, every typed prompt gets one extra block of hidden context. Claude reads it and you don't see it. It says:

- write the final message in that language if it would be at most `wordLimit` words in English
- say what the English reply would have said, without simplifying
- keep commands, file names, identifiers, quoted errors and code blocks as they are
- stay in English for a long reply, a decision or approval, a failure, an error or a warning
- keep everything else in English: notes between tool calls, files, commit messages, tool input
- don't mention the instruction

The plugin never edits Claude's reply. Whether a reply is short enough is Claude's call, which is why the limit is approximate.

## Deciding whether the switch happened

When the turn ends, the plugin looks at the final message with code blocks and inline code removed.

- No prose, or clearly English: nothing changes. A pending request stays pending, with the same language, and applies to your next typed prompt.
- Another language: the reply is kept for `en` and `explain`. If a request was pending, it ends.

"Clearly English" means at least 15% of the words are frequent English words such as "the", "and" and "is". "Another language" means some word has a letter English doesn't use, or is a frequent word of Spanish, German, French, Italian, Portuguese or Dutch. A reply of fewer than five words is too short to judge. After a switch request it counts as switched. Without one it is ignored.

This check doesn't identify the language. It only separates English from not English, so a reply in a language you didn't list is kept too.

### Prompts typed while Claude is working

Claude Code can answer a prompt typed over a running turn inside that turn, or give it a turn of its own. The event doesn't say which. So when the turn that was running ends, the plugin counts its reply only if it shows another language. It still waits for a turn of the prompt's own.

### Turns you didn't type

Turns that Claude Code starts by itself, such as a subagent reporting back, don't roll the dice and don't get the hidden context. They leave a pending request alone.

## English under a reply

With the `showEnglish` setting on, the `turn.complete` hook translates a reply it has just kept as one in another language. It makes the same `$.model.complete` call as `/langwich en`, keeps the translation in memory under the reply's text, and asks Claude Code to draw again. A `ui.render` hook on `AssistantMessage` then adds a rule and the translation to the text of that reply's row. A rewrite there changes what is drawn and leaves the stored message alone, so Claude doesn't read the English. If the model call fails, the plugin logs one line and the reply is shown alone. After a plugin reload, older replies are drawn without their English.

## The commands

`command.run` answers every `/langwich` command with `isTextDisplayOnly: true`. Claude Code then draws the text in the transcript and leaves it out of every request to the model. This is what keeps a translation or an explanation out of the conversation.

Claude still sees that a command was typed. Without help it reads that as a request that failed and answers it. So each command result also has one short hidden note for Claude: the plugin answered the user, nothing was asked, don't reply to it.

`en`, `explain` and `in` each make one call with `$.model.complete`, on Sonnet:

- `en` sends the kept reply and the prompt it answered, and asks for a faithful English translation.
- `explain` sends the same, and asks for the language, then meaning, grammar and word choice. A phrase or question after `explain` narrows it.
- `in <language>` reads Claude's last reply from the session with `$.session.messages`, in whatever language it was, and asks for a translation. So it works straight after a plugin reload or a resume. The translation becomes the kept reply, so `explain` and `en` work on it next.

`off` sets a flag and drops a pending request. `on` clears the flag.

## State

One object per session, in memory:

| Field | Meaning |
|---|---|
| `isOff` | Set by `/langwich off`. |
| `pendingLanguage` | The language of a request that hasn't been met yet. |
| `typedTurn` | The last typed prompt, the turn that was running when it was typed, and whether it asked for a switch. |
| `lastOtherLanguageReply` | The last reply in another language, with the prompt or the original it came from, for `en` and `explain`. |

A plugin reload or a new session starts this over. `/clear` doesn't.

## Tests

`claude plugin test .` loads the plugin the way Claude Code does and drives it with events. `tests/session.ts` stands in for the engine beneath the plugin: it records the hidden context that reaches each prompt and the requests sent to the model, and it sets the clock so a test can choose a hit or a miss and the language. Each test pins one decision, such as "a subagent's turn doesn't end a request" or "the command's output is display-only".
