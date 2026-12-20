import type { Locale } from '@/i18n/types'
import type { BannerState } from './banner/BannerState'
import { isToggleKind, type Edit } from './banner/Edit'
import { fill } from './fillTemplate'
import type { Request } from './RequestGenerator'

export interface Mistake {
  /** The wrong edit. */
  edit: Edit
  /** What the customer asked for. */
  request: Request
  /** The banner before the request. */
  before: BannerState
  /** The banner with the wrong edit. */
  now: BannerState
}

/**
 * Picks feedback for a wrong edit by comparing it with what was asked for.
 * Checked in the order that's most useful to fix first:
 *   1. a different tool (italic instead of bold), adding it or taking it OFF;
 *      text color vs. background mixed up gets its own line
 *   2. the wrong word (whether formatting went on OR off)
 *   3. the right word, but formatting turned OFF
 *   4. the right word plus extra
 *   5. only part of the word
 *   6. the right letters, but the wrong color/font/background
 */
export function mistakeFeedback({ edit, request, before, now }: Mistake, { dialogue: d, colorNames }: Locale): string {
  const asked = request.command
  if (edit.kind !== asked.kind) {
    // Text color instead of background (or the other way round): say which part was meant.
    if (
      (edit.kind === 'textColor' || edit.kind === 'background') &&
      (asked.kind === 'textColor' || asked.kind === 'background')
    ) {
      return fill(d.colorAreaFeedback[edit.kind], { color: colorNames[asked.value] })
    }
    // E.g. they clicked Underline on underlined text: it's gone now, so don't say "I didn't want that underline".
    if (isToggleKind(edit.kind) && edit.value === false) return d.turnedOffFeedback[edit.kind]
    return d.mistakeFeedback[edit.kind]
  }
  if (edit.kind === 'background') return d.wrongValueFeedback.background

  const lettersChangedIn = (state: BannerState) => before.diff(state).find((x) => x.property === edit.kind)?.indices ?? []
  const targetLetters = before.significantIndices(request.word ?? before.fullRange)
  const needed = lettersChangedIn(request.expectedState)
  const changed = lettersChangedIn(now)
  const target = request.word ? `**${request.word.text}**` : d.wholeSignTarget

  if (!changed.some((i) => targetLetters.includes(i))) return fill(d.wrongWordFeedback, { target })
  if (isToggleKind(edit.kind) && edit.value === false) return d.turnedOffFeedback[edit.kind]
  if (changed.some((i) => !targetLetters.includes(i))) return fill(d.tooMuchFeedback, { target })
  if (!needed.every((i) => changed.includes(i))) return d.partialWordFeedback
  if ((edit.kind === 'font' || edit.kind === 'textColor') && 'value' in asked && edit.value !== asked.value) {
    return d.wrongValueFeedback[edit.kind]
  }
  return fill(d.wrongWordFeedback, { target }) // shouldn't happen, but never stay silent
}
