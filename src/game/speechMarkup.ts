/**
 * The tiny markup used in dialogue lines (see src/i18n/en/dialogue.ts):
 *
 *   **Flappy**    the word on the banner the customer is talking about
 *   [[bold]]      shown WITH the requested change (bold, a color, a font...)
 *   {{undo}}      a copy of the Undo button (also {{redo}})
 *
 * Anything else is plain text.
 */
export type SpeechButton = 'undo' | 'redo'

export type SpeechPiece =
  | { style: 'plain' | 'target' | 'change'; text: string }
  | { style: 'button'; button: SpeechButton }

const MARKUP = /\*\*(.+?)\*\*|\[\[(.+?)\]\]|\{\{(undo|redo)\}\}/g

export function parseSpeech(text: string): SpeechPiece[] {
  const pieces: SpeechPiece[] = []
  let last = 0
  for (const match of text.matchAll(MARKUP)) {
    if (match.index > last) pieces.push({ text: text.slice(last, match.index), style: 'plain' })
    if (match[1] !== undefined) pieces.push({ text: match[1], style: 'target' })
    else if (match[2] !== undefined) pieces.push({ text: match[2], style: 'change' })
    else pieces.push({ style: 'button', button: match[3] as SpeechButton })
    last = match.index + match[0].length
  }
  if (last < text.length) pieces.push({ text: text.slice(last), style: 'plain' })
  return pieces
}

/**
 * The text with markup removed, e.g. for screen readers or logs.
 * Buttons become their label (pass the UI labels; defaults to the marker name).
 */
export function plainSpeech(text: string, buttonLabels: Record<SpeechButton, string> = { undo: 'undo', redo: 'redo' }): string {
  return parseSpeech(text)
    .map((p) => (p.style === 'button' ? buttonLabels[p.button] : p.text))
    .join('')
}
