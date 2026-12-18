# langwich

Language practice while you work in Claude Code. Now and then, Claude writes a short reply in a language you are learning. Code, commands and file names stay as they are.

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

## Install

langwich needs a Claude Code version that loads mods.

```
/plugin install langwich --marketplace realwasabi/langwich
```

Claude Code then asks for the settings.

## Settings

| Setting | Meaning | Default |
|---|---|---|
| Languages | The languages you are learning. | required |
| Frequency | The share of your prompts that get a switched reply, from 0 to 1. | 0.2 |
| Word limit | Only replies up to this many words are switched. | 60 |
| English underneath | Show the English under each switched reply. | off |

Change the frequency and word limit with `/config`. Change the languages with `claude plugin configure langwich`, then restart Claude Code.

## Commands

| Command | What it does |
|---|---|
| `/langwich en` | Shows the last switched reply in English. |
| `/langwich explain` | Explains its grammar and word choice. Add a question to ask about one part. |
| `/langwich in French` | Shows Claude's last reply in the language you name. |
| `/langwich off`, `/langwich on` | Stops and restarts switching for this session. |

Only you see what these commands show. [How langwich works](docs/how-it-works.md) has the details.

## Development

```bash
claude plugin validate . --strict
claude plugin test .
claude --plugin-dir .
```

## Licence

MIT. See `LICENSE`.
