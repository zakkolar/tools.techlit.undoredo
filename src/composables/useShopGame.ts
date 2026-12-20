import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { BackgroundColorId, FontId, TextColorId } from '@/data/palette'
import { ShopGame } from '@/game/ShopGame'
import type { GameConfig } from '@/game/config'
import type { CharRange } from '@/game/banner/BannerState'
import type { ToggleKind } from '@/game/banner/Edit'
import { playSound } from '@/game/Sound'
import { currentLocale, t } from '@/i18n'

/**
 * Wraps the plain-TypeScript ShopGame for Vue components.
 * The game emits "changed" and we bump `tick`, so every computed below re-reads it.
 */
export function useShopGame(config: GameConfig) {
  const game = new ShopGame({ config, locale: currentLocale.value })
  const tick = ref(0)
  game.on(() => tick.value++)

  const read = <T>(fn: () => T) =>
    computed(() => {
      void tick.value
      return fn()
    })

  const phase = read(() => game.phase)
  const customer = read(() => game.customer)
  const person = read(() => game.person)
  const speech = read(() => game.speech)
  const bannerState = read(() => game.editor.state)
  const entries = read(() => [...game.editor.entries])
  const currentIndex = read(() => game.editor.currentIndex)
  const canUndo = read(() => game.canEdit && game.editor.canUndo)
  const canRedo = read(() => game.canEdit && game.editor.canRedo)
  const canEdit = read(() => game.canEdit)
  const customerNumber = read(() => game.customerNumber)
  const timeRemaining = read(() => game.timeRemaining)
  const lastAction = read(() => game.lastAction)
  const mistakeMarks = read(() => game.mistakeMarks)

  /** The letters currently selected on the banner (kept by BannerCanvas). */
  const selection = ref<CharRange | null>(null)
  // Finished with a request: start the next one with nothing selected. Sync, so the selection is
  // already gone when BannerCanvas re-renders the text and restores what's selected.
  const taskSeq = read(() => game.taskSeq)
  watch(taskSeq, () => (selection.value = null), { flush: 'sync' })
  /** A short tip shown under the toolbar, e.g. "Select some words first!". */
  const hint = ref<string | null>(null)
  let hintTimer: ReturnType<typeof setTimeout> | undefined

  function showHint(text: string) {
    hint.value = text
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => (hint.value = null), 2500)
  }

  /** Formatting of the current selection, for the toolbar's active states. */
  const selectionFormat = computed(() => {
    const range = selection.value
    const state = bannerState.value
    if (!range) return { hasSelection: false, bold: false, italic: false, underline: false, font: null, textColor: null }
    return {
      hasSelection: true,
      bold: state.everyHas(range, 'bold', true),
      italic: state.everyHas(range, 'italic', true),
      underline: state.everyHas(range, 'underline', true),
      font: state.commonValue(range, 'font'),
      textColor: state.commonValue(range, 'textColor'),
    }
  })

  function needSelection(): CharRange | null {
    if (!canEdit.value) return null
    if (!selection.value) {
      showHint(t('selectFirst'))
      return null
    }
    return selection.value
  }

  const actions = {
    /** The shop owner's Start or Play again button. */
    openShop() {
      game.openShop()
    },
    /** The start button after the customer's greeting. */
    start() {
      game.startOrder()
    },
    /** The "next customer" button under a finished banner. */
    nextCustomer() {
      game.callNextCustomer()
    },
    toggle(kind: ToggleKind) {
      const range = needSelection()
      if (range) game.apply({ kind, range })
    },
    font(value: FontId) {
      const range = needSelection()
      if (range) game.apply({ kind: 'font', range, value })
    },
    textColor(value: TextColorId) {
      const range = needSelection()
      if (range) game.apply({ kind: 'textColor', range, value })
    },
    background(value: BackgroundColorId) {
      game.apply({ kind: 'background', value })
    },
    undo() {
      if (!game.undo() && canEdit.value) showHint(t('nothingToUndo'))
    },
    redo() {
      if (!game.redo() && canEdit.value) showHint(t('nothingToRedo'))
    },
  }

  // ---- sound ----

  watch(
    () => lastAction.value.seq,
    () => {
      if (!game.config.soundEnabled) return
      const action = lastAction.value
      if (action.type === 'undo') playSound('undo')
      else if (action.type === 'redo') playSound('redo')
      else if (action.type === 'edit') {
        playSound('edit')
        if (action.droppedIds.length > 0) playSound('crumple')
      }
    },
  )
  watch(
    () => speech.value?.id,
    () => {
      const cue = speech.value?.cue
      if (!game.config.soundEnabled || !cue) return
      if (cue === 'alert') playSound('alert')
      else if (cue === 'correct') playSound('correct')
      else if (cue === 'done') playSound('done')
    },
  )

  onBeforeUnmount(() => {
    clearTimeout(hintTimer)
    game.dispose()
  })

  game.start()

  return {
    game,
    phase,
    customer,
    person,
    speech,
    bannerState,
    entries,
    currentIndex,
    canUndo,
    canRedo,
    canEdit,
    customerNumber,
    timeRemaining,
    lastAction,
    mistakeMarks,
    selection,
    selectionFormat,
    hint,
    actions,
  }
}
