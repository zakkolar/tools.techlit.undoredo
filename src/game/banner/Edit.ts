import type { BackgroundColorId, FontId, TextColorId } from '@/data/palette'
import type { CharRange } from './BannerState'

export type ToggleKind = 'bold' | 'italic' | 'underline'
export type EditKind = ToggleKind | 'font' | 'textColor' | 'background'

export const TOGGLE_KINDS: ToggleKind[] = ['bold', 'italic', 'underline']
export const EDIT_KINDS: EditKind[] = [...TOGGLE_KINDS, 'font', 'textColor', 'background']

/** Whether this kind of edit turns something on or off (instead of choosing a color or font). */
export function isToggleKind(kind: EditKind): kind is ToggleKind {
  return (TOGGLE_KINDS as EditKind[]).includes(kind)
}

/** What the player asked the editor to do. Toggles work out their own on/off value. */
export type EditCommand =
  | { kind: ToggleKind; range: CharRange }
  | { kind: 'font'; range: CharRange; value: FontId }
  | { kind: 'textColor'; range: CharRange; value: TextColorId }
  | { kind: 'background'; value: BackgroundColorId }

/** A finished edit, as recorded in history. */
export type Edit =
  | { kind: ToggleKind; range: CharRange; value: boolean }
  | { kind: 'font'; range: CharRange; value: FontId }
  | { kind: 'textColor'; range: CharRange; value: TextColorId }
  | { kind: 'background'; range: null; value: BackgroundColorId }
