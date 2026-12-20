import { sameFormat, type BannerState } from './BannerState'
import type { Edit, EditCommand } from './Edit'

/**
 * Works out what a command does to a banner, without changing anything.
 * Toggles behave like a word processor: Bold turns bold ON unless every
 * selected letter is already bold, in which case it turns bold OFF.
 * Returns null if the command wouldn't change the banner.
 */
export function computeEdit(state: BannerState, command: EditCommand): { edit: Edit; state: BannerState } | null {
  const edit = toEdit(state, command)
  if (edit.range && edit.range.end <= edit.range.start) return null
  const next =
    edit.kind === 'background' ? state.withBackground(edit.value) : state.withFormat(edit.range, { [edit.kind]: edit.value })
  // Compare every character (not just letters) so e.g. underlining a space still registers as a step.
  const changed =
    next.background !== state.background || next.chars.some((c, i) => !sameFormat(c.format, state.chars[i]!.format))
  return changed ? { edit, state: next } : null
}

function toEdit(state: BannerState, command: EditCommand): Edit {
  switch (command.kind) {
    case 'bold':
    case 'italic':
    case 'underline':
      return { ...command, value: !state.everyHas(command.range, command.kind, true) }
    case 'font':
    case 'textColor':
      return { ...command }
    case 'background':
      return { ...command, range: null }
  }
}
