import { en } from '@/i18n/en'
import type { Locale } from '@/i18n/types'
import { BannerEditor, type EditorEvent } from './banner/BannerEditor'
import { BannerState, type CharRange } from './banner/BannerState'
import type { Edit, EditCommand } from './banner/Edit'
import { DEFAULT_CONFIG, type GameConfig } from './config'
import { CustomerFactory, randomLook, type Customer, type Mood, type Person } from './Customer'
import { DialogueLines, type LineList } from './DialogueLines'
import { fill } from './fillTemplate'
import { mistakeFeedback } from './mistakeFeedback'
import { randomInt, type Rng } from './random'
import { RequestGenerator, type Request } from './RequestGenerator'

/** What the customer is waiting for the student to do. */
export type Goal =
  | 'edit' // do the current request
  | 'undoMistake' // undo a wrong edit
  | 'undoChangeOfMind' // undo a correct edit the customer no longer wants
  | 'redo' // bring back the edit they just undid
  | 'undoAll' // undo back to the original banner (super picky customer, or a confused one)
  | 'restore' // the student undid something without being asked: put it back

/**
 * intro: the shop owner explains the game, until the student clicks Start.
 * greeting: the customer explains what they need; editing starts when the student clicks the start button.
 * leaving: nobody is at the counter; the next customer is on their way.
 * gameOver: time ran out, and the shop owner says how it went.
 */
export type Phase = 'intro' | 'greeting' | 'working' | 'thanking' | 'leaving' | 'gameOver'

/** A sound/animation hint for the UI to go with a new line of speech. */
export type SpeechCue = 'arrive' | 'request' | 'correct' | 'alert' | 'retry' | 'done'

/**
 * A short line shown before the instructions. Its mood sets the face and animation,
 * so students can tell right away whose fault it is:
 *   urgent   the student made a mistake ("Uh-oh!", shaking)
 *   happy    the student did it right ("Perfect!")
 *   thinking the customer is changing their mind ("Hmmmm...", calm)
 */
export interface SpeechOpener {
  text: string
  mood: Mood
  /** How long it shows. */
  ms: number
}

export interface Speech {
  id: number
  /** Shown one after another, then replaced by `text`. Often empty. */
  openers: SpeechOpener[]
  /** May contain markup; see speechMarkup.ts. */
  text: string
  mood: Mood
  cue: SpeechCue
  /** The change being asked for, so [[marked]] words can be shown with it. */
  highlight: EditCommand | null
  /** Label for a button under the speech (Start, the reply to a greeting, Play again). */
  button: string | null
}

/** What a wrong edit changed, so the banner can point it out while the customer complains. */
export interface MistakeMarks {
  /** Letters whose formatting the wrong edit changed. */
  ranges: CharRange[]
  /** The wrong edit changed the background. */
  background: boolean
}

export interface LastAction {
  seq: number
  type: 'reset' | 'edit' | 'undo' | 'redo'
  /** History entry ids thrown away by this edit (undone steps that got replaced). */
  droppedIds: number[]
}

export interface ShopGameOptions {
  config?: GameConfig
  /** Where all customer text comes from. English by default. */
  locale?: Locale
  rng?: Rng
  /** Runs `fn` after `ms`. Replaceable in tests. */
  schedule?: (fn: () => void, ms: number) => void
}

/**
 * The game: the shop owner explains it, then customers arrive, ask for edits, react to what the student does,
 * and leave when their banner is done. Every check compares the banner with
 * a target BannerState, so it doesn't matter HOW the student gets there
 * (undo button, keyboard shortcut, or fixing it by hand).
 */
export class ShopGame {
  readonly editor = new BannerEditor()
  readonly config: GameConfig

  private readonly rng: Rng
  private readonly locale: Locale
  private readonly schedule: (fn: () => void, ms: number) => void
  private readonly customers: CustomerFactory
  private readonly requests: RequestGenerator
  private readonly lines: DialogueLines
  private listeners: (() => void)[] = []
  private timers: ReturnType<typeof setTimeout>[] = []

  phase: Phase = 'intro'
  goal: Goal = 'edit'
  customer: Customer | null = null
  /** Explains the game and says how it went. Looks different each time the game loads. (Customer ids start at 1.) */
  readonly shopOwner: Person
  speech: Speech | null = null
  request: Request | null = null
  /** Customers whose banner got finished this round. */
  servedCount = 0
  /** The current customer's number in line (the first is 1). */
  customerNumber = 1
  /** Seconds left in the round. Only counts down if there's a time limit. */
  timeRemaining: number
  /** Requests finished so far, including any the customer then asked to undo. */
  editsDone = 0
  /** How many requests this customer makes in total. */
  totalEdits = 0
  isPicky = false
  lastAction: LastAction = { seq: 0, type: 'reset', droppedIds: [] }
  /** Set while the customer is complaining about a wrong edit; cleared by the student's next action. */
  mistakeMarks: MistakeMarks | null = null

  /**
   * Goes up when a request is finished and when a new one is asked: the student is done with the
   * letters they selected, so the UI clears the selection. Stays the same while they fix a mistake.
   */
  taskSeq = 0

  /** The banner before the current request (what "undo" should return to). */
  private beforeState: BannerState | null = null
  /** The banner with the edit the customer undid (what "redo" should return to). */
  private editedState: BannerState | null = null
  /** Picky customers start over only once. */
  private hasStartedOver = false
  /** Why the customer wants everything undone: picky starts the banner over, confused keeps the progress. */
  private undoAllReason: 'picky' | 'confused' = 'picky'
  /** Steps from the current history entry to the customer's target after the last action (negative = undo). */
  private lastDistance: number | null = null
  private speechId = 0
  /** Goes up when a round starts or ends, so timers left over from before do nothing. */
  private round = 0

  constructor(options: ShopGameOptions = {}) {
    this.config = options.config ?? DEFAULT_CONFIG
    this.timeRemaining = this.config.timeLimit
    this.rng = options.rng ?? Math.random
    this.locale = options.locale ?? en
    this.schedule =
      options.schedule ??
      ((fn, ms) => {
        this.timers.push(setTimeout(fn, ms))
      })
    this.shopOwner = { id: 0, look: randomLook(this.rng) }
    this.customers = new CustomerFactory(this.locale.dialogue, this.rng)
    this.requests = new RequestGenerator(this.locale, this.rng)
    this.lines = new DialogueLines(this.locale.dialogue, this.rng)
    this.editor.on((event) => this.onEditorEvent(event))
  }

  get canEdit(): boolean {
    return this.phase === 'working' && this.customer !== null
  }

  /** Who's at the counter (while leaving: who was). */
  get person(): Person | null {
    return this.phase === 'intro' || this.phase === 'gameOver' ? this.shopOwner : this.customer
  }

  on(listener: () => void): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener)
    }
  }

  /** Shows the shop owner's instructions. */
  start(): void {
    this.phase = 'intro'
    this.say([], this.instructions(), 'happy', 'arrive', null, this.locale.ui.start)
  }

  dispose(): void {
    this.timers.forEach(clearTimeout)
    this.timers = []
    this.listeners = []
  }

  // ---- what the student can do ----

  /** The student clicked Start or Play again: the round begins, and the first customer is on their way. */
  openShop(): boolean {
    if (this.phase !== 'intro' && !(this.phase === 'gameOver' && this.config.showPlayAgain)) return false
    this.round++
    this.phase = 'leaving'
    this.servedCount = 0
    this.customerNumber = 1
    this.timeRemaining = this.config.timeLimit
    if (this.config.timeLimit > 0) this.scheduleInRound(() => this.tick(), 1000)
    this.emit()
    this.scheduleInRound(() => this.nextCustomer(), this.config.leaveMs)
    return true
  }

  /** The student clicked the start button: the customer gives their first request. */
  startOrder(): boolean {
    if (this.phase !== 'greeting') return false
    this.phase = 'working'
    this.askNext('', 'neutral', 'request')
    return true
  }

  apply(command: EditCommand): boolean {
    return this.canEdit && this.editor.apply(command) !== null
  }

  undo(): boolean {
    return this.canEdit && this.editor.undo() !== null
  }

  redo(): boolean {
    return this.canEdit && this.editor.redo() !== null
  }

  /** The student clicked "next customer" under a finished banner: this customer leaves, the next arrives. */
  callNextCustomer(): boolean {
    if (this.phase !== 'thanking') return false
    this.phase = 'leaving'
    this.customerNumber++
    this.emit()
    this.scheduleInRound(() => this.nextCustomer(), this.config.leaveMs)
    return true
  }

  // ---- the round ----

  private tick(): void {
    this.timeRemaining--
    if (this.timeRemaining <= 0) return this.endRound()
    this.scheduleInRound(() => this.tick(), 1000)
    this.emit()
  }

  /** Time's up: play stops right away, even in the middle of a banner. */
  private endRound(): void {
    this.round++
    this.phase = 'gameOver'
    this.customer = null
    this.request = null
    this.mistakeMarks = null
    const { none, one, many } = this.locale.dialogue.shopOwner.gameOver
    const line = this.servedCount === 0 ? none : this.servedCount === 1 ? one : many
    const button = this.config.showPlayAgain ? this.locale.ui.playAgain : null
    this.say([], fill(line, { count: this.servedCount }), 'happy', 'done', null, button)
  }

  private scheduleInRound(fn: () => void, ms: number): void {
    const round = this.round
    this.schedule(() => {
      if (round === this.round) fn()
    }, ms)
  }

  private instructions(): string {
    const { instructions, undoOnly, undoAndRedo, timed } = this.locale.dialogue.shopOwner
    const parts = [instructions, this.config.redoRequestsEnabled ? undoAndRedo : undoOnly]
    if (this.config.timeLimit > 0) parts.push(timed)
    return parts.join(' ')
  }

  // ---- customer lifecycle ----

  private nextCustomer(): void {
    const customer = this.customers.create()
    this.customer = customer
    this.phase = 'greeting'
    this.editsDone = 0
    this.totalEdits = randomInt(...this.config.editsPerBanner, this.rng)
    this.isPicky = this.rng() < this.config.pickyCustomerChance
    this.hasStartedOver = false
    this.request = null
    this.beforeState = null
    this.goal = 'edit'
    this.editor.reset(BannerState.fromText(customer.signText))
    this.lastAction = { seq: this.lastAction.seq + 1, type: 'reset', droppedIds: [] }
    this.mistakeMarks = null
    this.say([], customer.intro, 'neutral', 'arrive', null, this.line('startButtonLabels'))
  }

  /** The banner is done: the customer says thanks and waits for the student's "next customer" click. */
  private finishBanner(): void {
    this.phase = 'thanking'
    this.servedCount++
    this.say([], this.line('thankYous'), 'thrilled', 'done')
  }

  // ---- reacting to the student ----

  private onEditorEvent(event: EditorEvent): void {
    if (event.type === 'reset') return
    this.mistakeMarks = null
    this.lastAction = {
      seq: this.lastAction.seq + 1,
      type: event.type,
      droppedIds: event.type === 'edit' ? event.dropped.map((e) => e.id) : [],
    }
    if (this.phase === 'working' && this.request && this.beforeState) {
      const goalBefore = this.goal
      const speechBefore = this.speech?.id
      this.evaluate(event)
      // Still waiting for the same thing? Make sure it's reachable, and nudge if they moved the wrong way.
      if (this.goal === goalBefore && this.speech?.id === speechBefore) this.checkProgress(event)
      this.lastDistance = this.distanceToTarget() ?? null
    }
    this.emit()
  }

  private evaluate(event: EditorEvent): void {
    const state = this.editor.state
    const request = this.request!
    const before = this.beforeState!

    switch (this.goal) {
      case 'edit':
        if (state.equals(request.expectedState)) return this.requestDone()
        if (state.equals(before)) return
        if (event.type === 'edit') return this.mistake(event.entry.edit!)
        // Redo brought back an old mistake: that's the same as making it again (so: undo it).
        if (event.type === 'redo' && event.entry.edit) return this.mistake(event.entry.edit)
        // They undid a finished edit: ask for it back.
        this.goal = 'restore'
        return this.say(this.mistakeOpeners(), this.line('restoreRequests'), 'urgent', 'alert')

      case 'undoMistake':
      case 'restore':
        if (state.equals(request.expectedState)) return this.requestDone()
        if (state.equals(before)) {
          this.goal = 'edit'
          return this.say([], `${this.line('retryPrefixes')} ${request.text}`, 'neutral', 'retry', request.command)
        }
        return

      case 'undoChangeOfMind':
        if (!state.equals(before)) return
        if (this.config.redoRequestsEnabled && this.canRedoChange() && this.rng() < this.config.redoAfterUndoChance) {
          this.goal = 'redo'
          return this.sayChangeOfMind('redoRequests')
        }
        return this.askNext(this.line('insteadPrefixes'), 'neutral', 'retry', [request.kind])

      case 'redo':
        if (!this.editedState || !state.equals(this.editedState)) return
        return this.askAfterPraise()

      case 'undoAll':
        if (!state.equals(this.editor.original)) return
        if (this.undoAllReason === 'confused') {
          // The mix-up wasn't really the student's fault: keep their progress.
          return this.askNext(this.line('confusedRestartPrefixes'), 'happy', 'correct')
        }
        return this.askNext(this.line('freshStartPrefixes'), 'happy', 'correct')
    }
  }

  /**
   * Called when an action didn't reach the customer's target.
   * - If the target is no longer anywhere in the history (a new edit threw away
   *   the redo steps), undo/redo can't get there. The customer gets confused and
   *   asks to undo back to the original banner, which is always reachable.
   * - If the student moved further from the target, the customer says which
   *   button to press.
   */
  private checkProgress(event: EditorEvent): void {
    const distance = this.distanceToTarget()
    if (distance === undefined) return // nothing to reach (working on a request)
    if (distance === null) {
      this.goal = 'undoAll'
      this.undoAllReason = 'confused'
      // Calm, like a change of mind, but without praise: this edit wasn't what they asked for.
      return this.say([this.thinkingOpener()], this.line('confusedRequests'), 'thinking', 'request')
    }
    if (this.lastDistance === null || Math.abs(distance) <= Math.abs(this.lastDistance)) return
    if (distance < 0) {
      const list = event.type === 'edit' ? 'extraEditUndoNudges' : 'wrongWayUndoNudges'
      return this.say([], this.line(list), 'urgent', 'alert')
    }
    this.say([], this.line('wrongWayRedoNudges'), 'urgent', 'alert')
  }

  /** The banner the customer is waiting to see, or null while they're waiting on a request. */
  private targetState(): BannerState | null {
    switch (this.goal) {
      case 'undoMistake':
      case 'undoChangeOfMind':
      case 'restore':
        return this.beforeState
      case 'redo':
        return this.editedState
      case 'undoAll':
        return this.editor.original
      case 'edit':
        return null
    }
  }

  /**
   * Steps from the current history entry to the nearest entry matching the target
   * (negative = undo, positive = redo). null if no entry matches (unreachable by
   * undo/redo); undefined if there is no target.
   */
  private distanceToTarget(): number | null | undefined {
    const target = this.targetState()
    if (!target) return undefined
    const current = this.editor.currentIndex
    let best: number | null = null
    this.editor.entries.forEach((entry, i) => {
      if (entry.stateAfter.equals(target) && (best === null || Math.abs(i - current) < Math.abs(best))) {
        best = i - current
      }
    })
    return best
  }

  private requestDone(): void {
    this.editsDone++
    this.taskSeq++
    // Never change their mind about the last edit, so the finished banner always has something on it.
    if (this.editsDone >= this.totalEdits) return this.finishBanner()
    if (this.isPicky && !this.hasStartedOver && this.editsDone >= this.config.pickyAfterEdits) {
      this.hasStartedOver = true
      this.goal = 'undoAll'
      this.undoAllReason = 'picky'
      return this.sayChangeOfMind('undoAllRequests')
    }
    if (this.rng() < this.config.undoRequestChance) {
      this.editedState = this.editor.state
      this.goal = 'undoChangeOfMind'
      return this.sayChangeOfMind('undoRequests')
    }
    this.askAfterPraise()
  }

  private askAfterPraise(): void {
    this.askNext(this.line('praise'), 'happy', 'correct')
  }

  private mistake(edit: Edit): void {
    this.goal = 'undoMistake'
    const request = this.request!
    const before = this.beforeState!
    const now = this.editor.state
    this.mistakeMarks = { ranges: before.changedRanges(now), background: before.background !== now.background }
    // The request is passed as the highlight, so [[...]] in a line shows the change that was wanted.
    const text = mistakeFeedback({ edit, request, before, now }, this.locale)
    this.say(this.mistakeOpeners(), text, 'urgent', 'alert', request.command)
  }

  // ---- helpers ----

  private askNext(prefix: string, mood: Mood, cue: SpeechCue, avoid: Request['kind'][] = []): void {
    const avoidKinds = this.request ? [this.request.kind, ...avoid] : avoid
    this.taskSeq++
    this.beforeState = this.editor.state
    this.request = this.requests.next(this.editor.state, avoidKinds)
    this.goal = 'edit'
    this.say([], prefix ? `${prefix} ${this.request.text}` : this.request.text, mood, cue, this.request.command)
  }

  /** The student did what was asked, but the customer wants something else: praise, a pause to think, then the request. */
  private sayChangeOfMind(list: 'undoRequests' | 'redoRequests' | 'undoAllRequests'): void {
    const praise: SpeechOpener = { text: this.line('praise'), mood: 'happy', ms: this.config.praiseMs }
    const command = this.request!.command
    const text = fill(this.line(list), { change: this.changeName(command) })
    this.say([praise, this.thinkingOpener()], text, 'thinking', 'correct', command)
  }

  /**
   * Whether the Redo button can bring back the edit the customer just had undone. It can't
   * if the student took it off by hand (e.g. clicked Bold again), since that's a new edit.
   */
  private canRedoChange(): boolean {
    return this.editor.entries.some((e, i) => i > this.editor.currentIndex && e.stateAfter.equals(this.editedState!))
  }

  /** One word for an edit: "pink", "Spooky", "bold"... */
  private changeName(command: EditCommand): string {
    switch (command.kind) {
      case 'textColor':
      case 'background':
        return this.locale.colorNames[command.value]
      case 'font':
        return this.locale.fontNames[command.value]
      default:
        return this.locale.dialogue.toggleNames[command.kind]
    }
  }

  private thinkingOpener(): SpeechOpener {
    return { text: this.line('changeOfMindOpeners'), mood: 'thinking', ms: this.config.thinkingMs }
  }

  private mistakeOpeners(): SpeechOpener[] {
    return [{ text: this.line('mistakeExclamations'), mood: 'urgent', ms: this.config.exclamationMs }]
  }

  private say(
    openers: SpeechOpener[],
    text: string,
    mood: Mood,
    cue: SpeechCue,
    highlight: EditCommand | null = null,
    button: string | null = null,
  ): void {
    this.speech = { id: ++this.speechId, openers, text, mood, cue, highlight, button }
    this.emit()
  }

  private line(list: LineList): string {
    return this.lines.pick(list)
  }

  private emit(): void {
    for (const l of this.listeners) l()
  }
}
