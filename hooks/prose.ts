// Words that are frequent in English and rare or absent in other languages.
// Words such as "a", "in", "no", "was" and "so" are left out because Spanish,
// German, French or Italian use them too.
const ENGLISH_FUNCTION_WORDS: ReadonlySet<string> = new Set([
  'the', 'and', 'of', 'to', 'is', 'are', 'it', 'that', 'this', 'these', 'those',
  'with', 'for', 'you', 'your', 'have', 'has', 'had', 'not', 'but', 'from', 'they',
  'their', 'will', 'would', 'can', 'could', 'should', 'be', 'been', 'there', 'which',
  'what', 'when', 'where', 'if', 'then', 'than', 'its', 'by', 'we', 'our', 'does',
  'did', 'were', 'into', 'about', 'also', 'only', 'each', 'both', 'because',
  "it's", "i'll", "i've", "don't", "doesn't", "didn't", "isn't", "can't", "that's",
])

const ENGLISH_SHARE_THRESHOLD = 0.15

// Frequent words of Spanish, German, French, Italian, Portuguese and Dutch
// that English prose doesn't use. Words such as "die", "den", "van" and "per"
// are left out because English uses them too.
const OTHER_LANGUAGE_FUNCTION_WORDS: ReadonlySet<string> = new Set([
  'el', 'los', 'las', 'que', 'y', 'para', 'con', 'por', 'una', 'uno', 'del', 'pero', 'como', 'esto', 'esta',
  'der', 'das', 'und', 'ist', 'nicht', 'ich', 'mit', 'ein', 'eine', 'auf', 'auch', 'sich', 'jetzt', 'wir',
  'le', 'les', 'et', 'est', 'une', 'pour', 'dans', 'avec', 'sur', 'pas', 'nous', 'vous', 'mais',
  'il', 'che', 'sono', 'gli', 'della', 'anche', 'questo', 'ora',
  'os', 'um', 'uma', 'com', 'mas', 'isso', 'agora',
  'het', 'een', 'niet', 'ik', 'voor', 'maar', 'ook', 'nu',
])

const LETTER_OUTSIDE_ENGLISH = /[^\P{L}a-z]/u

const FENCED_CODE_BLOCK = /```[\s\S]*?(```|$)/g
const INLINE_CODE = /`[^`\n]*`/g
const NON_LETTERS_AT_EITHER_END = /^[^\p{L}]+|[^\p{L}]+$/gu

/** The words of a reply that are prose: lowercased, with code blocks, inline code and punctuation removed. */
export function proseWords(reply: string): string[] {
  return reply
    .replace(FENCED_CODE_BLOCK, ' ')
    .replace(INLINE_CODE, ' ')
    .toLowerCase()
    .split(/\s+/)
    .map(token => token.replace(NON_LETTERS_AT_EITHER_END, ''))
    .filter(word => word !== '')
}

/** Whether any of the lowercased words has a letter English doesn't use, or is a frequent word of another language. */
export function showsAnotherLanguage(words: readonly string[]): boolean {
  return words.some(word => LETTER_OUTSIDE_ENGLISH.test(word) || OTHER_LANGUAGE_FUNCTION_WORDS.has(word))
}

/** Whether enough of the words are English function words for the text to be English. */
export function isClearlyEnglish(words: readonly string[]): boolean {
  if (words.length === 0) return false
  const englishWordCount = words.filter(word => ENGLISH_FUNCTION_WORDS.has(word)).length
  return englishWordCount / words.length >= ENGLISH_SHARE_THRESHOLD
}
