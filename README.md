# langwich

Language practice while you work in Claude Code. On some of the prompts you type, Claude writes its reply in a language you are learning. Only short replies are switched, so a long answer always arrives in English. Commands, file names, identifiers, quoted errors and code blocks stay as they are.

## Settings

Claude Code asks for these when you enable the plugin. Change the two numbers later with `/config`. Change the languages with `claude plugin configure langwich@tev-local`, then restart Claude Code.

| Setting | Meaning | Default |
|---|---|---|
| Languages | The languages you are learning, one per entry. Each switched reply uses one of them. | none, required |
| Frequency | The share of your prompts that ask for a switched reply, from 0 to 1. | 0.2 |
| Word limit | A reply is switched only when it would be at most this many words. | 60 |

## Commands

```
/langwich en
/langwich explain
/langwich explain why "lea" and not "lee"?
/langwich off
/langwich on
```

- `en` shows the English translation of the last reply that was in another language.
- `explain` explains that reply: meaning, grammar and word choice. Add a phrase or a question to ask about one part.
- `off` and `on` stop and restart switching for the current session.

Claude never reads these commands or their output. They don't change the conversation.

## How a switch works

- The plugin rolls the dice on each prompt you type. Prompts from subagents, other sessions and scheduled tasks never roll.
- On a hit, Claude is asked to write its final message of that turn in the language if the message is short enough. Notes between tool calls, files, commit messages and tool input stay in English.
- If the reply turns out long and stays in English, the request waits for your next prompt with a short reply.
- A reply Claude writes in another language for any other reason, for example because you wrote in that language, also works with `en` and `explain` when it has at least five words.
- A reply counts as another language when it has letters English doesn't use, or frequent words of Spanish, German, French, Italian, Portuguese or Dutch. After a switch request, a reply of fewer than five words always counts.
- Nothing is saved between sessions. After a restart or a resume, the plugin starts fresh and is on.

## With the claudish-local rewriter

`claudish-local` rewrites any reply with 200 or more non-space prose characters into plain English, which undoes a switched reply of that size. When it is on, set the word limit to 30 or lower, or raise `CLAUDISH_MIN_CHARS`.

## Development

```bash
claude plugin validate . --strict
claude plugin test .
claude --plugin-dir .
```
