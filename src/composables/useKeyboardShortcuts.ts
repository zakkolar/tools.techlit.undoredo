import { onBeforeUnmount, onMounted } from 'vue'
import type { ToggleKind } from '@/game/banner/Edit'

interface ShortcutActions {
  toggle(kind: ToggleKind): void
  undo(): void
  redo(): void
}

/** Ctrl (or ⌘ on Mac) + B / I / U / Z / Y, and Ctrl+Shift+Z for redo. */
export function useKeyboardShortcuts(actions: ShortcutActions) {
  function onKeyDown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return
    const key = e.key.toLowerCase()
    const handlers: Record<string, () => void> = {
      b: () => actions.toggle('bold'),
      i: () => actions.toggle('italic'),
      u: () => actions.toggle('underline'),
      z: () => (e.shiftKey ? actions.redo() : actions.undo()),
      y: () => actions.redo(),
    }
    const handler = handlers[key]
    if (!handler) return
    // Stop the browser's own shortcuts (e.g. Ctrl+B opens bookmarks in some browsers).
    e.preventDefault()
    if (!e.repeat || key === 'z' || key === 'y') handler()
  }

  onMounted(() => window.addEventListener('keydown', onKeyDown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
}
