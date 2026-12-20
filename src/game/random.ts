/** A random number generator returning values in [0, 1). Math.random by default; seeded in tests. */
export type Rng = () => number

/** A small seeded RNG (mulberry32), for repeatable tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pickOne<T>(items: readonly T[], rng: Rng): T {
  if (items.length === 0) throw new Error('pickOne: empty list')
  return items[Math.floor(rng() * items.length)]!
}

export function randomInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1))
}

/**
 * Picks random items while avoiding the last few picks, so the same line
 * doesn't come up twice in a row.
 */
export class RandomPicker<T> {
  private recent: T[] = []
  private readonly memory: number

  constructor(
    private readonly items: readonly T[],
    private readonly rng: Rng = Math.random,
    memory = 3,
  ) {
    this.memory = Math.max(0, Math.min(memory, items.length - 1))
  }

  pick(): T {
    const fresh = this.items.filter((i) => !this.recent.includes(i))
    const choice = pickOne(fresh.length > 0 ? fresh : this.items, this.rng)
    this.recent.push(choice)
    if (this.recent.length > this.memory) this.recent.shift()
    return choice
  }
}
