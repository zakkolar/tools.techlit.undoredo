import type { Locale } from '../types'

/**
 * Color and font names. Students see these in the toolbar AND customers say
 * them in requests ("Make it purple!", "Use the Spooky font!"), so keep them
 * short and kid-friendly.
 */
export const colorNames: Locale['colorNames'] = {
  black: 'black',
  white: 'white',
  red: 'red',
  orange: 'orange',
  yellow: 'yellow',
  green: 'green',
  blue: 'blue',
  purple: 'purple',
  pink: 'pink',
}

export const fontNames: Locale['fontNames'] = {
  plain: 'Plain',
  bubbly: 'Bubbly',
  spooky: 'Spooky',
  fancy: 'Fancy',
  typewriter: 'Typewriter',
  chunky: 'Chunky',
}
