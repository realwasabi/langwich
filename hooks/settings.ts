import type { PluginOptions } from 'claude-code'

export type Settings = {
  languages: readonly string[]
  frequency: number
  wordLimit: number
}

/**
 * Turns the plugin's options into settings. Returns undefined when no language
 * is listed. Claude Code checks the two numbers against the ranges in
 * plugin.json before the plugin loads.
 */
export function readSettings(options: PluginOptions): Settings | undefined {
  const languages = (options.languages as readonly string[])
    .map(language => language.trim())
    .filter(language => language !== '')
  if (languages.length === 0) return undefined

  return {
    languages,
    frequency: options.frequency as number,
    wordLimit: options.wordLimit as number,
  }
}
