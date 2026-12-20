import { shallowRef } from 'vue'
import { fill } from '@/game/fillTemplate'
import type { Locale, UiStrings } from './types'
import { en } from './en'

/**
 * All text in the game comes from a Locale. To add a language, copy src/i18n/en/
 * to a new folder (e.g. src/i18n/es/), translate it, and add it here.
 */
export const locales: Record<string, Locale> = { en }

export const DEFAULT_LOCALE = 'en'

/** The active locale. Reactive, so a future language switcher can just set it. */
export const currentLocale = shallowRef<Locale>(locales[DEFAULT_LOCALE]!)

export function setLocale(code: string): void {
  const locale = locales[code]
  if (!locale) throw new Error(`Unknown locale: ${code}`)
  currentLocale.value = locale
  document.documentElement.lang = locale.code
  document.title = locale.ui.appTitle
}

type StringKey = { [K in keyof UiStrings]: UiStrings[K] extends string ? K : never }[keyof UiStrings]

/** Looks up an interface string and fills in {placeholders}. */
export function t(key: StringKey, vars: Record<string, string | number> = {}): string {
  return fill(currentLocale.value.ui[key], vars)
}

export type { Locale } from './types'
