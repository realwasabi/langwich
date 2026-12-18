# langwich

Language practice while you work in Claude Code. On some of the prompts you type, Claude writes its reply in a language you are learning. Only short replies are switched, so a long answer always arrives in English. Commands, file names, identifiers, quoted errors and code blocks stay as they are.

Here is part of a session with French in the settings. The second reply is switched, and the rest stay in English:

```
> the settings tests fail since I changed the plugin manifest. can you look?

The manifest now stores `languages` as one line of text, but `readSettings` still expects a list. I'll split the line on commas, or on spaces when no name has a space in it, and rerun the tests.

> do the tests pass now?

Oui, les 35 tests passent. J'ai corrigé `readSettings` dans `hooks/settings.ts` : la liste des langues arrive sous forme d'une seule ligne de texte.

> /langwich en

Yes, all 35 tests pass. I fixed `readSettings` in `hooks/settings.ts`: the list of languages arrives as a single line of text.

> great, commit it

Committed as `fix: read the language list from one line of text`.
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

A command works only at the start of a message. Claude never reads the output of these commands. It sees that you typed one, plus a note saying nothing was asked of it. So it doesn't comment.

## How a switch works

- On each prompt you type, the plugin decides at random whether to ask for a switch. The frequency setting sets the odds.
- On a hit, Claude writes the final message of that turn in the language, if it is short enough. Files, commit messages and everything else stay in English.
- A message that asks you to decide something, reports an error or warns about a risk stays in English. The switch then waits for your next prompt.

[How langwich works](docs/how-it-works.md) describes the code behind each of these points.

## Development

```bash
claude plugin validate . --strict
claude plugin test .
claude --plugin-dir .
```

The tests run the plugin's hooks through Claude Code's test kit, with a mock clock in place of the dice.

## Licence

MIT. See `LICENSE`.
