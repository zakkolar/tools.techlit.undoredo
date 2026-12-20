import type { BannerState, CharRange, FormatRun } from './BannerState'

/** Neighbouring pieces of banner text that are all marked as a mistake, or one unmarked piece. */
export interface MarkedRunGroup {
  marked: boolean
  runs: FormatRun[]
}

/**
 * The banner's formatting runs, split further wherever a marked range starts or ends.
 * Neighbouring marked runs are grouped together, so one outline can go around a whole
 * mistake even when its letters have different formatting.
 */
export function groupMarkedRuns(state: BannerState, markedRanges: CharRange[]): MarkedRunGroup[] {
  const isMarked = (i: number) => markedRanges.some((r) => i >= r.start && i < r.end)
  const groups: MarkedRunGroup[] = []
  for (const run of state.runs()) {
    let start = run.start
    for (let i = run.start + 1; i <= run.end; i++) {
      const marked = isMarked(start)
      if (i < run.end && isMarked(i) === marked) continue
      const text = state.chars.slice(start, i).map((c) => c.ch).join('')
      const piece: FormatRun = { start, end: i, text, format: run.format }
      const last = groups[groups.length - 1]
      if (marked && last?.marked) last.runs.push(piece)
      else groups.push({ marked, runs: [piece] })
      start = i
    }
  }
  return groups
}
