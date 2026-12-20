import type { Locale } from '../types'
import { dialogue } from './dialogue'
import { colorNames, fontNames } from './palette'
import { ui } from './ui'

export const en: Locale = { code: 'en', ui, dialogue, colorNames, fontNames }
