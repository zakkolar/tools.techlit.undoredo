/**
 * The colors and fonts students can pick from.
 * Their names (what students see and customers say) live in the locale:
 * src/i18n/en/palette.ts. Font files live in public/fonts/.
 */

/**
 * Text colors. White isn't one: it can't be read on any background.
 * `isLight`: gets a thin dark outline when shown on white (e.g. in the speech bubble).
 */
export const TEXT_COLORS = {
  black: { hex: '#1f2937', isLight: false },
  red: { hex: '#e11d48', isLight: false },
  orange: { hex: '#f97316', isLight: true },
  yellow: { hex: '#facc15', isLight: true },
  green: { hex: '#16a34a', isLight: false },
  blue: { hex: '#2563eb', isLight: false },
  purple: { hex: '#9333ea', isLight: false },
  pink: { hex: '#f472b6', isLight: true },
} as const

/**
 * Background colors: pale shades of the text colors (same names), so text stays
 * readable on top, even text of the same color. Black isn't one.
 */
export const BACKGROUND_COLORS = {
  white: { hex: '#ffffff' },
  red: { hex: '#ffd6cc' },
  orange: { hex: '#ffe6c7' },
  yellow: { hex: '#fef6b4' },
  green: { hex: '#d3fadf' },
  blue: { hex: '#d6e7ff' },
  purple: { hex: '#f1e4ff' },
  pink: { hex: '#fbe0f5' },
} as const

export type TextColorId = keyof typeof TEXT_COLORS
export type BackgroundColorId = keyof typeof BACKGROUND_COLORS
/** Any color name (used for the names in the locale). */
export type ColorId = TextColorId | BackgroundColorId

export const TEXT_COLOR_IDS = Object.keys(TEXT_COLORS) as TextColorId[]
export const BACKGROUND_COLOR_IDS = Object.keys(BACKGROUND_COLORS) as BackgroundColorId[]

/**
 * Customers only ask for text/background pairs at least this readable (WCAG
 * contrast ratio). Banner text is very large, so this is lower than the 3:1
 * usually asked of large text; it rules out e.g. yellow text on any background.
 */
export const MIN_REQUEST_CONTRAST = 2

export function isReadable(text: TextColorId, background: BackgroundColorId): boolean {
  return contrastRatio(TEXT_COLORS[text].hex, BACKGROUND_COLORS[background].hex) >= MIN_REQUEST_CONTRAST
}

/** WCAG contrast ratio between two #rrggbb colors (1 = identical, 21 = black on white). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const FONTS = {
  plain: { family: "'Teachers', sans-serif" },
  bubbly: { family: "'Chewy', cursive" },
  spooky: { family: "'Creepster', cursive" },
  fancy: { family: "'Pacifico', cursive" },
  typewriter: { family: "'Special Elite', monospace" },
  chunky: { family: "'Bungee', sans-serif" },
} as const

export type FontId = keyof typeof FONTS
export const FONT_IDS = Object.keys(FONTS) as FontId[]

/** What every banner starts as. */
export const DEFAULT_TEXT_COLOR: TextColorId = 'black'
export const DEFAULT_BACKGROUND: BackgroundColorId = 'white'
export const DEFAULT_FONT: FontId = 'plain'
