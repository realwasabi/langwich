# langwich

Language practice while you work in Claude Code. On some of the prompts you type, Claude writes its reply in a language you are learning. Only short replies are switched, so a long answer always arrives in English. Commands, file names, identifiers, quoted errors and code blocks stay as they are.

A switched reply looks like this, with French in the settings:

```
> do the tests pass now?

Oui, les 35 tests passent. J'ai corrigé `readSettings` dans `hooks/settings.ts` : la liste des langues arrive sous forme d'une seule ligne de texte.
```

When you can't follow a reply, `/langwich en` shows it in English and `/langwich explain` explains the grammar and the word choice. Both answers are shown to you only. They stay out of the conversation, so the work carries on as if you hadn't asked.

## Install

langwich is a mod, so it needs a Claude Code version that loads mods. At the prompt of a terminal session:

```
/plugin install langwich --marketplace realwasabi/langwich
```

From a shell:

```bash
claude plugin install langwich --marketplace realwasabi/langwich
```

Answer `y` to add the marketplace, choose a scope, then fill in the settings. The repository is private for now, so the install works only for people who can read it on GitHub and whose machine already has a git credential for github.com.

## Settings

Claude Code asks for these when you install the plugin. Change the two numbers later with `/config`. Change the languages with `claude plugin configure langwich`, then restart Claude Code.

| Setting | Meaning | Default |
|---|---|---|
| Langwich languages | The languages you are learning, separated by commas, or by spaces when no name has a space in it. Each switched reply uses one of them. | none, required |
| Langwich frequency | The share of your prompts that ask for a switched reply, from 0 to 1. | 0.2 |
| Langwich word limit | A reply is switched only when it would be at most this many words. | 60 |
| Langwich English underneath | Show the English translation under each reply in another language, below a rule. | off |

With "Langwich English underneath" on, the plugin translates each such reply with one extra model call when the turn ends. Claude wrote the reply straight in the other language, so the English is a translation of it. Claude never reads that English.

To see a switch straight away, set the frequency to 1 and ask a short question. If the list of languages is empty, the plugin does nothing and says so once at the start of the session.

## Commands

```
/langwich in French
/langwich en
/langwich explain
/langwich explain why "lea" and not "lee"?
/langwich off
/langwich on
```

- `in` shows Claude's last reply in the language you name, whatever language the reply was in and however long it is. The language doesn't have to be in your settings. `explain` then explains that translation, and `en` translates it back.
- `en` shows the English translation of the last reply that was in another language.
- `explain` says which language that reply is in, then explains it: meaning, grammar and word choice. Add a phrase or a question to ask about one part.
- `off` and `on` stop and restart switching for the current session.

A command works only at the start of a message. Claude never reads the output of these commands. It sees that you typed one, with a note that nothing was asked of it, so the session carries on without a comment.

## How a switch works

- The plugin rolls the dice on each prompt you type. Prompts from subagents, other sessions and scheduled tasks never roll.
- On a hit, Claude is asked to write its final message of that turn in the language if the message is short enough. Notes between tool calls, files, commit messages and tool input stay in English.
- A final message that asks you to decide or approve something, reports a failure or an error, or warns about a risk stays in English.
- If the reply stays in English, because it is long or for one of those reasons, the request waits for your next prompt with a short reply. It keeps the same language while it waits.
- A reply Claude writes in another language for any other reason, for example because you wrote in that language, also works with `en` and `explain` when it has at least five words.
- A reply counts as another language when it has letters English doesn't use, or frequent words of Spanish, German, French, Italian, Portuguese or Dutch. After a switch request, a reply of fewer than five words always counts.
- Nothing is saved between sessions. After a restart or a resume, the plugin starts fresh and is on.

[How langwich works](docs/how-it-works.md) describes the code behind each of these points.

## Limits

- The word limit, the English-only cases and "don't mention this" are instructions to Claude. Nothing in code enforces them. A switched reply can run somewhat over the limit.
- `en`, `explain` and `in` each make one extra model call, on Sonnet, through your Claude Code account. The call gets the reply and the prompt it answered.
- A language written without spaces between words, such as Japanese or Chinese, isn't counted well by the word limit.
- Another language written with plain English letters and none of the listed frequent words, such as Indonesian, can go unrecognised. `en` and `explain` then don't pick the reply up.
- A short English line on a switched turn, such as "Tests fail.", can count as the switched reply.
- `/clear` doesn't reset the plugin. `off`, the last kept reply and a waiting request all survive it.
- Prompts sent through Remote Control never roll the dice.

## Future direction

The same practice could work in chat apps: now and then a message you receive is shown in a language you are learning, with the original under a rule.

- Telegram: a bot only sees chats it was added to, and nothing can change how the official apps draw another person's message. So this needs a client we control, built on Telegram's client library (TDLib) or its client API, that draws the translation and the original together. Not yet checked: what Telegram's terms allow for such a client.
- A message aggregator: if we use or build one, it already draws every message itself, so the switch fits there for all chat services at once. This is the likelier home.
- What carries over from this plugin: the dice, the word limit, the cases that stay in the original language, and `en`, `explain` and `in` as asides.

## With a plain-English rewriter

A plugin that rewrites Claude's replies into plain English undoes a switched reply. `claudish-local` does this for any reply with 200 or more non-space prose characters. When it is on, set the word limit to 30 or lower, or raise `CLAUDISH_MIN_CHARS`.

## Development

```bash
claude plugin validate . --strict
claude plugin test .
claude --plugin-dir .
```

The tests run the plugin's hooks through Claude Code's test kit, with a mock clock in place of the dice.

## Licence

MIT. See `LICENSE`.
