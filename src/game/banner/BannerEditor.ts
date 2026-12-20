import { HistoryStack } from '../HistoryStack'
import { BannerState } from './BannerState'
import { computeEdit } from './computeEdit'
import type { Edit, EditCommand } from './Edit'

export interface HistoryEntry {
  id: number
  /** null for the "Original banner" entry at the bottom of the stack. */
  edit: Edit | null
  stateAfter: BannerState
}

export type EditorEvent =
  | { type: 'reset' }
  | { type: 'edit'; entry: HistoryEntry; dropped: HistoryEntry[] }
  | { type: 'undo'; entry: HistoryEntry }
  | { type: 'redo'; entry: HistoryEntry }

type Listener = (event: EditorEvent) => void

let nextEntryId = 1

/**
 * The banner being edited, plus its undo/redo history.
 * Every edit pushes a snapshot of the new banner onto the history stack.
 */
export class BannerEditor {
  private history: HistoryStack<HistoryEntry>
  private listeners: Listener[] = []

  constructor(initial: BannerState = BannerState.fromText('')) {
    this.history = new HistoryStack(this.baseEntry(initial))
  }

  get state(): BannerState {
    return this.history.current.stateAfter
  }

  get original(): BannerState {
    return this.history.entries[0]!.stateAfter
  }

  get entries(): readonly HistoryEntry[] {
    return this.history.entries
  }

  get currentIndex(): number {
    return this.history.currentIndex
  }

  get canUndo(): boolean {
    return this.history.canUndo
  }

  get canRedo(): boolean {
    return this.history.canRedo
  }

  on(listener: Listener): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener)
    }
  }

  /** Starts over with a new banner and an empty history. */
  reset(initial: BannerState): void {
    this.history = new HistoryStack(this.baseEntry(initial))
    this.emit({ type: 'reset' })
  }

  /** Applies a formatting command. Returns the new history entry, or null if nothing changed. */
  apply(command: EditCommand): HistoryEntry | null {
    const result = computeEdit(this.state, command)
    if (!result) return null
    const entry: HistoryEntry = { id: nextEntryId++, edit: result.edit, stateAfter: result.state }
    const dropped = this.history.push(entry)
    this.emit({ type: 'edit', entry, dropped })
    return entry
  }

  undo(): HistoryEntry | null {
    const undone = this.history.undo()
    if (undone) this.emit({ type: 'undo', entry: undone })
    return undone
  }

  redo(): HistoryEntry | null {
    const redone = this.history.redo()
    if (redone) this.emit({ type: 'redo', entry: redone })
    return redone
  }

  private baseEntry(state: BannerState): HistoryEntry {
    return { id: nextEntryId++, edit: null, stateAfter: state }
  }

  private emit(event: EditorEvent): void {
    for (const l of this.listeners) l(event)
  }
}
