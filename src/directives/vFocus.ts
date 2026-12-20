import type { ObjectDirective } from 'vue'

/** Whether the student last pressed buttons with the keyboard. (Shortcuts like Ctrl+Z don't count.) */
let usingKeyboard = false
window.addEventListener(
  'keydown',
  (e) => {
    if (['Tab', 'Enter', ' '].includes(e.key)) usingKeyboard = true
  },
  true,
)
window.addEventListener('pointerdown', () => (usingKeyboard = false), true)

/**
 * Focuses a button when it appears, so Enter or Space works too.
 * Browsers may show the focus ring even for mouse users, so data-hide-focus-ring
 * turns it off (see .primary-button) unless the student is using the keyboard.
 */
export const vFocus: ObjectDirective<HTMLElement> = {
  mounted(el) {
    if (!usingKeyboard) {
      el.dataset.hideFocusRing = ''
      el.addEventListener('blur', () => delete el.dataset.hideFocusRing, { once: true })
    }
    el.focus({ preventScroll: true })
  },
}
