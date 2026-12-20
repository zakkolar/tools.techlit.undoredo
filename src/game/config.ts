/**
 * Numbers to tune after play-testing.
 *
 * Teachers can set many of them in the link, after the #. See configFromHash for the names, and
 * public/customize/undoredo.json for the form at customize.techlit.tools. Change a default here and
 * in that file (a test checks that they match).
 */
export interface GameConfig {
  /** How long a round lasts, in seconds. 0 = no timer: the game never ends. */
  timeLimit: number
  /** Whether students get a "play again" button when time runs out. */
  showPlayAgain: boolean
  /** Chance (0–1) that a customer changes their mind after a correct edit and asks for an undo. */
  undoRequestChance: number
  /**
   * Whether customers ever change their mind back and ask for a REDO after a change-of-mind undo.
   * When false they never do; the Redo button still works, and customers still ask
   * for a redo if the student undoes something by mistake.
   */
  redoRequestsEnabled: boolean
  /** Chance (0–1) that, after a change-of-mind undo, they change their mind AGAIN and ask for a redo. */
  redoAfterUndoChance: number
  /** Chance (0–1) that a customer is "super picky" and asks to undo everything back to the start, once. */
  pickyCustomerChance: number
  /** A picky customer asks to undo everything after this many edits. */
  pickyAfterEdits: number
  /**
   * How many edits each customer asks for in TOTAL (a random number from min to max).
   * Edits they later ask to undo count too, even when a picky customer starts over,
   * so this controls how long a customer takes.
   */
  editsPerBanner: [min: number, max: number]
  /** How long the shaky exclamation ("Waaaaaiiiit!!!") shows before the feedback on a mistake. */
  exclamationMs: number
  /** Before a change of mind: how long the praise ("Perfect!") shows... */
  praiseMs: number
  /** ...and then how long the customer thinks ("Hmmmm...") before saying what they want instead. */
  thinkingMs: number
  /** How long the leaving animation takes before the next customer arrives. */
  leaveMs: number
  soundEnabled: boolean
}

export const DEFAULT_CONFIG: GameConfig = {
  timeLimit: 180,
  showPlayAgain: false,
  undoRequestChance: 0.33,
  redoRequestsEnabled: true,
  redoAfterUndoChance: 0.5,
  pickyCustomerChance: 0.1,
  pickyAfterEdits: 2,
  editsPerBanner: [4, 6],
  exclamationMs: 1400,
  praiseMs: 1200,
  thinkingMs: 1800,
  leaveMs: 900,
  soundEnabled: true,
}

/** Whether the link is for playing (#play, or any settings). Without anything after the #, teachers see the overview. */
export function isGameHash(hash: string): boolean {
  return hash.replace(/^#/, '').length > 0
}

/**
 * DEFAULT_CONFIG with any settings from the link, e.g. #timeLimit=120&undoChance=50.
 * Chances are percents (0 to 100). Anything missing or unreadable keeps its default.
 */
export function configFromHash(hash: string): GameConfig {
  const params = new URLSearchParams(hash.replace(/^#/, ''))

  const whole = (key: string, fallback: number, min: number, max = Infinity): number => {
    const n = parseInt(params.get(key) ?? '', 10)
    return Number.isNaN(n) ? fallback : Math.min(max, Math.max(min, n))
  }
  const percent = (key: string, fallback: number) => whole(key, fallback * 100, 0, 100) / 100
  const onOff = (key: string, fallback: boolean): boolean => {
    const raw = params.get(key)
    return raw ? raw.toLowerCase() !== 'false' : fallback
  }

  const d = DEFAULT_CONFIG
  const minEdits = whole('minEdits', d.editsPerBanner[0], 1)
  return {
    ...d,
    timeLimit: whole('timeLimit', d.timeLimit, 0),
    showPlayAgain: onOff('showPlayAgain', d.showPlayAgain),
    soundEnabled: onOff('useSound', d.soundEnabled),
    undoRequestChance: percent('undoChance', d.undoRequestChance),
    redoRequestsEnabled: onOff('redoEnabled', d.redoRequestsEnabled),
    redoAfterUndoChance: percent('redoChance', d.redoAfterUndoChance),
    pickyCustomerChance: percent('pickyChance', d.pickyCustomerChance),
    pickyAfterEdits: whole('pickyAfterEdits', d.pickyAfterEdits, 1),
    editsPerBanner: [minEdits, Math.max(minEdits, whole('maxEdits', d.editsPerBanner[1], 1))],
  }
}
