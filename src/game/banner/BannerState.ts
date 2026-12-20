import {
  type BackgroundColorId,
  type TextColorId,
  type FontId,
  DEFAULT_BACKGROUND,
  DEFAULT_FONT,
  DEFAULT_TEXT_COLOR,
} from '@/data/palette'

export interface TextFormat {
  bold: boolean
  italic: boolean
  underline: boolean
  font: FontId
  textColor: TextColorId
}

export type FormatProperty = keyof TextFormat

export const FORMAT_PROPERTIES: FormatProperty[] = ['bold', 'italic', 'underline', 'font', 'textColor']

export interface BannerChar {
  readonly ch: string
  readonly format: Readonly<TextFormat>
}

/** A half-open range of character indices: [start, end). */
export interface CharRange {
  start: number
  end: number
}

export interface WordRange extends CharRange {
  text: string
}

export interface FormatRun extends CharRange {
  text: string
  format: Readonly<TextFormat>
}

/** One property that differs between two banners, and the letters it differs on. */
export interface BannerDifference {
  property: FormatProperty | 'background'
  /** Indices of the (significant) characters that differ. Empty for `background`. */
  indices: number[]
}

export const DEFAULT_FORMAT: Readonly<TextFormat> = Object.freeze({
  bold: false,
  italic: false,
  underline: false,
  font: DEFAULT_FONT,
  textColor: DEFAULT_TEXT_COLOR,
})

/**
 * Letters and digits are "significant": they are what the customer cares about.
 * Spaces and punctuation are ignored when banners are compared, so selecting
 * "Flappy " (with the trailing space) still counts as formatting "Flappy".
 */
export function isSignificant(ch: string): boolean {
  return /[\p{L}\p{N}]/u.test(ch)
}

export function sameFormat(a: Readonly<TextFormat>, b: Readonly<TextFormat>): boolean {
  return FORMAT_PROPERTIES.every((p) => a[p] === b[p])
}

/**
 * An immutable snapshot of a banner: its text, the formatting of every
 * character, and the background color. Every edit makes a new BannerState,
 * which is what makes undo/redo simple: history just keeps the snapshots.
 */
export class BannerState {
  readonly chars: readonly BannerChar[]
  readonly background: BackgroundColorId
  readonly text: string

  constructor(chars: readonly BannerChar[], background: BackgroundColorId) {
    this.chars = chars
    this.background = background
    this.text = chars.map((c) => c.ch).join('')
  }

  static fromText(text: string, background: BackgroundColorId = DEFAULT_BACKGROUND): BannerState {
    return new BannerState(
      [...text].map((ch) => ({ ch, format: DEFAULT_FORMAT })),
      background,
    )
  }

  get length(): number {
    return this.chars.length
  }

  get fullRange(): CharRange {
    return { start: 0, end: this.chars.length }
  }

  /** Words (runs of letters, digits and apostrophes), with punctuation trimmed off. */
  get words(): WordRange[] {
    const result: WordRange[] = []
    for (const m of this.text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu)) {
      const start = m.index
      result.push({ start, end: start + m[0].length, text: m[0] })
    }
    return result
  }

  /** Indices of significant characters inside a range. */
  significantIndices(range: CharRange = this.fullRange): number[] {
    const out: number[] = []
    for (let i = Math.max(0, range.start); i < Math.min(this.length, range.end); i++) {
      if (isSignificant(this.chars[i]!.ch)) out.push(i)
    }
    return out
  }

  withFormat(range: CharRange, patch: Partial<TextFormat>): BannerState {
    const chars = this.chars.map((c, i) =>
      i >= range.start && i < range.end ? { ch: c.ch, format: { ...c.format, ...patch } } : c,
    )
    return new BannerState(chars, this.background)
  }

  withBackground(background: BackgroundColorId): BannerState {
    return new BannerState(this.chars, background)
  }

  /** Neighbouring characters with identical formatting, merged into one span. */
  runs(): FormatRun[] {
    const runs: FormatRun[] = []
    this.chars.forEach((c, i) => {
      const last = runs[runs.length - 1]
      if (last && sameFormat(last.format, c.format)) {
        last.end = i + 1
        last.text += c.ch
      } else {
        runs.push({ start: i, end: i + 1, text: c.ch, format: c.format })
      }
    })
    return runs
  }

  /** True if every significant character in the range has `property === value`. */
  everyHas<P extends FormatProperty>(range: CharRange, property: P, value: TextFormat[P]): boolean {
    const idx = this.significantIndices(range)
    const check = idx.length > 0 ? idx : rangeIndices(range, this.length)
    return check.length > 0 && check.every((i) => this.chars[i]!.format[property] === value)
  }

  /** The value of a property if it's the same across the range's significant characters, else null. */
  commonValue<P extends FormatProperty>(range: CharRange, property: P): TextFormat[P] | null {
    const idx = this.significantIndices(range)
    const check = idx.length > 0 ? idx : rangeIndices(range, this.length)
    if (check.length === 0) return null
    const first = this.chars[check[0]!]!.format[property]
    return check.every((i) => this.chars[i]!.format[property] === first) ? first : null
  }

  diff(other: BannerState): BannerDifference[] {
    const out: BannerDifference[] = []
    if (this.background !== other.background) out.push({ property: 'background', indices: [] })
    for (const property of FORMAT_PROPERTIES) {
      const indices: number[] = []
      for (let i = 0; i < Math.min(this.length, other.length); i++) {
        if (!isSignificant(this.chars[i]!.ch)) continue
        if (this.chars[i]!.format[property] !== other.chars[i]!.format[property]) indices.push(i)
      }
      if (indices.length > 0) out.push({ property, indices })
    }
    return out
  }

  /**
   * Ranges of characters (spaces included) whose formatting differs from `other`.
   * Used to show students exactly which letters a wrong edit changed.
   */
  changedRanges(other: BannerState): CharRange[] {
    const ranges: CharRange[] = []
    for (let i = 0; i < Math.min(this.length, other.length); i++) {
      if (sameFormat(this.chars[i]!.format, other.chars[i]!.format)) continue
      const last = ranges[ranges.length - 1]
      if (last && last.end === i) last.end = i + 1
      else ranges.push({ start: i, end: i + 1 })
    }
    return ranges
  }

  /** Same text, same background, same formatting on every letter (spaces/punctuation ignored). */
  equals(other: BannerState): boolean {
    if (this === other) return true
    if (this.text !== other.text || this.background !== other.background) return false
    for (let i = 0; i < this.length; i++) {
      const a = this.chars[i]!
      const b = other.chars[i]!
      if (a.format !== b.format && isSignificant(a.ch) && !sameFormat(a.format, b.format)) return false
    }
    return true
  }
}

function rangeIndices(range: CharRange, length: number): number[] {
  const out: number[] = []
  for (let i = Math.max(0, range.start); i < Math.min(length, range.end); i++) out.push(i)
  return out
}
