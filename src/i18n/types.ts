import type { ColorId, FontId } from '@/data/palette'
import type { EditKind, ToggleKind } from '@/game/banner/Edit'

export interface Scenario {
  /** Short id, only used internally. */
  id: string
  /** What the customer says when they walk in. */
  intros: string[]
  /** Banner text options. Keep them short enough to fit on a banner (about 2–6 words). */
  signs: string[]
}

/** Everything customers say. See src/i18n/en/dialogue.ts for what each list is for. */
export interface DialogueContent {
  shopOwner: {
    instructions: string
    /** One of these comes next, depending on whether customers ask for redos. */
    undoAndRedo: string
    undoOnly: string
    /** Added at the end when there's a timer. */
    timed: string
    /** What they say when time runs out, by how many customers were helped. `many` has a {count}. */
    gameOver: { none: string; one: string; many: string }
  }
  scenarios: Scenario[]
  signNames: string[]
  startButtonLabels: string[]
  praise: string[]
  requestTemplates: Record<EditKind, { whole: string[]; word: string[] }>
  mistakeExclamations: string[]
  changeOfMindOpeners: string[]
  mistakeFeedback: Record<EditKind, string>
  colorAreaFeedback: Record<'textColor' | 'background', string>
  wrongValueFeedback: Record<'font' | 'textColor' | 'background', string>
  wrongWordFeedback: string
  /** How {target} reads in wrongWordFeedback when the request was for the whole sign. */
  wholeSignTarget: string
  partialWordFeedback: string
  tooMuchFeedback: string
  turnedOffFeedback: Record<ToggleKind, string>
  retryPrefixes: string[]
  undoRequests: string[]
  toggleNames: Record<ToggleKind, string>
  redoRequests: string[]
  insteadPrefixes: string[]
  undoAllRequests: string[]
  freshStartPrefixes: string[]
  restoreRequests: string[]
  confusedRequests: string[]
  confusedRestartPrefixes: string[]
  extraEditUndoNudges: string[]
  wrongWayUndoNudges: string[]
  wrongWayRedoNudges: string[]
  thankYous: string[]
}

/** Interface text (buttons, captions, tips). */
export interface UiStrings {
  appTitle: string
  /** On the digital display on the wall, above the customer's number. */
  nowServing: string
  /** On the digital display on the wall, above the time. */
  timeLeft: string
  /** The shop owner's buttons. */
  start: string
  playAgain: string
  toolbarLabel: string
  bold: string
  italic: string
  underline: string
  font: string
  mixedFont: string
  textColor: string
  background: string
  undo: string
  redo: string
  /** Tooltip with keyboard shortcut, e.g. "Bold ({shortcut})". */
  withShortcut: string
  selectFirst: string
  nothingToUndo: string
  nothingToRedo: string
  historyTitle: string
  historyCurrent: string
  bannerDone: string
  /** Button in the customer's speech bubble when their banner is done. */
  nextCustomer: string
  /** Letters drawn in the new font in the history list. */
  fontSample: string
  captions: {
    original: string
    boldOn: string
    boldOff: string
    italicOn: string
    italicOff: string
    underlineOn: string
    underlineOff: string
    font: string
    textColor: string
    background: string
  }
}

export interface Locale {
  /** BCP 47 code, e.g. "en". Used for <html lang>. */
  code: string
  ui: UiStrings
  dialogue: DialogueContent
  /** Names of colors and fonts, shown in the toolbar AND used by customers ("Make it purple!"). */
  colorNames: Record<ColorId, string>
  fontNames: Record<FontId, string>
}
