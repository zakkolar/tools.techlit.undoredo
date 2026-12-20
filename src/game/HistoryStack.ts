/**
 * An undo/redo history.
 *
 * Entries are kept in order (oldest first). `currentIndex` points at the entry
 * the user is "on". Undo moves the pointer down, redo moves it up. Entries
 * above the pointer are "undone" but kept, so they can be redone, until a
 * new entry is pushed, which throws them away.
 *
 * Entry 0 is the starting point and can never be undone past.
 */
export class HistoryStack<T> {
  private items: T[]
  private index = 0

  constructor(base: T) {
    this.items = [base]
  }

  get entries(): readonly T[] {
    return this.items
  }

  get currentIndex(): number {
    return this.index
  }

  get current(): T {
    return this.items[this.index]!
  }

  get canUndo(): boolean {
    return this.index > 0
  }

  get canRedo(): boolean {
    return this.index < this.items.length - 1
  }

  /** Adds a new entry on top of the current one. Returns any undone entries that were thrown away. */
  push(entry: T): T[] {
    const dropped = this.items.splice(this.index + 1)
    this.items.push(entry)
    this.index = this.items.length - 1
    return dropped
  }

  /** Moves down one step. Returns the entry that was undone, or null if there's nothing to undo. */
  undo(): T | null {
    if (!this.canUndo) return null
    const undone = this.items[this.index]!
    this.index--
    return undone
  }

  /** Moves up one step. Returns the entry that was redone, or null if there's nothing to redo. */
  redo(): T | null {
    if (!this.canRedo) return null
    this.index++
    return this.items[this.index]!
  }
}
