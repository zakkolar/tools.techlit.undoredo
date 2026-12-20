import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import type { BannerState, CharRange } from '@/game/banner/BannerState'

/**
 * Keeps `selection` in step with the text selected in the browser, as a range of banner characters.
 * Every piece of text inside `textEl` must be a span with a data-start attribute: the index of its first character.
 */
export function useBannerSelection(
  textEl: Ref<HTMLElement | null>,
  state: () => BannerState,
  selection: Ref<CharRange | null>,
) {
  // ---- reading the selection ----

  function spans(): HTMLElement[] {
    return textEl.value ? [...textEl.value.querySelectorAll<HTMLElement>('[data-start]')] : []
  }

  /** Converts the browser's selection into a [start, end) range of banner characters. */
  function readSelection(): CharRange | null {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !textEl.value) return null
    const range = sel.getRangeAt(0)
    let start = Infinity
    let end = -Infinity
    for (const span of spans()) {
      const text = span.firstChild
      if (!(text instanceof Text) || !range.intersectsNode(text)) continue
      const base = Number(span.dataset.start)
      const s = range.startContainer === text ? range.startOffset : 0
      const e = range.endContainer === text ? range.endOffset : text.length
      if (e <= s) continue
      start = Math.min(start, base + s)
      end = Math.max(end, base + e)
    }
    return end > start ? { start, end } : null
  }

  function onSelectionChange() {
    selection.value = readSelection()
  }

  // ---- restoring the selection after the spans are re-rendered ----

  function locate(index: number, isEnd: boolean): { node: Text; offset: number } | null {
    const all = spans()
    for (const span of all) {
      const text = span.firstChild
      if (!(text instanceof Text)) continue
      const base = Number(span.dataset.start)
      const inside = isEnd ? index <= base + text.length : index < base + text.length
      if (inside) return { node: text, offset: Math.max(0, index - base) }
    }
    const last = all[all.length - 1]?.firstChild
    return last instanceof Text ? { node: last, offset: last.length } : null
  }

  function restoreSelection(range: CharRange) {
    const from = locate(range.start, false)
    const to = locate(range.end, true)
    const sel = window.getSelection()
    if (!from || !to || !sel) return
    sel.setBaseAndExtent(from.node, from.offset, to.node, to.offset)
  }

  watch(
    state,
    async () => {
      const keep = selection.value
      await nextTick()
      if (keep) restoreSelection(keep)
    },
  )

  // The game cleared the selection: clear it in the browser too. (readSelection() is already null if the student did it.)
  watch(
    selection,
    (range) => {
      if (!range && readSelection()) window.getSelection()?.removeAllRanges()
    },
    { flush: 'post' },
  )

  onMounted(() => document.addEventListener('selectionchange', onSelectionChange))
  onBeforeUnmount(() => {
    document.removeEventListener('selectionchange', onSelectionChange)
    // Each customer gets a new banner: don't carry the selection over to the next banner.
    window.getSelection()?.removeAllRanges()
    selection.value = null
  })
}
