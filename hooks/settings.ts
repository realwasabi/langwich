import type { PluginOptions } from 'claude-code'

export type Settings = {
  languages: readonly string[]
  frequency: number
  wordLimit: number
  showEnglish: boolean
}

// The settings screen saves the list as one line of text. Commas separate
// the languages when the line has any, so a name can have a space in it.
function languagesInOneLine(line: string): string[] {
  return line.split(line.includes(',') ? ',' : /\s+/)
}

/**
 * Turns the plugin's options into settings. Returns undefined when no language
 * is listed. Claude Code checks the two numbers against the ranges in
 * plugin.json before the plugin loads.
 */
export function readSettings(options: PluginOptions): Settings | undefined {
  const listed = options.languages as string | readonly string[]
  const languages = (typeof listed === 'string' ? languagesInOneLine(listed) : listed)
    .map(language => language.trim())
    .filter(language => language !== '')
  if (languages.length === 0) return undefined

  return {
    languages,
    frequency: options.frequency as number,
    wordLimit: options.wordLimit as number,
    showEnglish: options.showEnglish as boolean,
  }
}
