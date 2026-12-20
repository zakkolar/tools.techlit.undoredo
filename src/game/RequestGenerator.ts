import { BACKGROUND_COLOR_IDS, FONT_IDS, isReadable, TEXT_COLOR_IDS, type FontId } from '@/data/palette'
import type { Locale } from '@/i18n/types'
import type { BannerState, CharRange, WordRange } from './banner/BannerState'
import { computeEdit } from './banner/computeEdit'
import { EDIT_KINDS, isToggleKind, type EditCommand, type EditKind } from './banner/Edit'
import { fill } from './fillTemplate'
import { pickOne, type Rng } from './random'

export interface Request {
  kind: EditKind
  command: EditCommand
  /** The word the customer asked about, or null for the whole sign. */
  word: WordRange | null
  /** What the banner should look like once the request is done. */
  expectedState: BannerState
  /** What the customer says, e.g. 'Make **"Flappy"** purple!' */
  text: string
}

/** Chance a (non-background) request targets a single word instead of the whole sign. */
const WORD_TARGET_CHANCE = 0.6

/**
 * Makes up the customer's next request, based on what the banner looks like now.
 * Every request is possible in one step and actually changes something.
 */
export class RequestGenerator {
  constructor(
    private readonly locale: Locale,
    private readonly rng: Rng = Math.random,
  ) {}

  next(state: BannerState, avoidKinds: EditKind[] = []): Request {
    for (let attempt = 0; attempt < 100; attempt++) {
      const kinds = EDIT_KINDS.filter((k) => !avoidKinds.includes(k))
      const request = this.tryMake(state, pickOne(kinds.length > 0 ? kinds : EDIT_KINDS, this.rng))
      if (request) return request
    }
    // Fallback: some background color is always possible.
    for (const kind of EDIT_KINDS) {
      const request = this.tryMake(state, kind)
      if (request) return request
    }
    throw new Error('RequestGenerator: no possible request')
  }

  private tryMake(state: BannerState, kind: EditKind): Request | null {
    const word = kind === 'background' ? null : this.pickTarget(state)
    const range: CharRange = word ?? state.fullRange
    const command = this.makeCommand(state, kind, range)
    if (!command) return null

    const result = computeEdit(state, command)
    if (!result || result.state.equals(state)) return null
    // Toggle requests only ever turn things ON.
    if (isToggleKind(kind) && result.edit.value !== true) return null

    return {
      kind,
      command,
      word,
      expectedState: result.state,
      text: this.describe(kind, word, command),
    }
  }

  /** A word to change, or null for the whole sign. */
  private pickTarget(state: BannerState): WordRange | null {
    if (this.rng() >= WORD_TARGET_CHANCE) return null
    const words = state.words
    // Skip tiny words and words that appear twice (the customer couldn't say which one they mean).
    const usable = words.filter(
      (w) => w.text.length >= 2 && words.filter((o) => o.text.toLowerCase() === w.text.toLowerCase()).length === 1,
    )
    return usable.length > 0 ? pickOne(usable, this.rng) : null
  }

  private makeCommand(state: BannerState, kind: EditKind, range: CharRange): EditCommand | null {
    const letters = state.significantIndices(range)
    const allLetters = state.significantIndices()
    switch (kind) {
      case 'bold':
      case 'italic':
      case 'underline':
        return { kind, range }
      case 'font': {
        const options = FONT_IDS.filter((f) => !letters.every((i) => state.chars[i]!.format.font === f))
        return options.length > 0 ? { kind, range, value: pickOne(options, this.rng) as FontId } : null
      }
      case 'textColor': {
        const options = TEXT_COLOR_IDS.filter(
          (c) => isReadable(c, state.background) && !letters.every((i) => state.chars[i]!.format.textColor === c),
        )
        return options.length > 0 ? { kind, range, value: pickOne(options, this.rng) } : null
      }
      case 'background': {
        // Don't pick a background that would hide any of the words.
        const used = new Set(allLetters.map((i) => state.chars[i]!.format.textColor))
        const options = BACKGROUND_COLOR_IDS.filter((c) => c !== state.background && [...used].every((u) => isReadable(u, c)))
        return options.length > 0 ? { kind, value: pickOne(options, this.rng) } : null
      }
    }
  }

  private describe(kind: EditKind, word: WordRange | null, command: EditCommand): string {
    const templates = this.locale.dialogue.requestTemplates[kind]
    const list = word && templates.word.length > 0 ? templates.word : templates.whole
    const vars: Record<string, string> = { word: word?.text ?? '' }
    if (command.kind === 'font') vars.font = this.locale.fontNames[command.value]
    if (command.kind === 'textColor' || command.kind === 'background') vars.color = this.locale.colorNames[command.value]
    return fill(pickOne(list, this.rng), vars)
  }
}
