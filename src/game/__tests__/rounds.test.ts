import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, type GameConfig } from '../config'
import { seededRng } from '../random'
import { ShopGame } from '../ShopGame'

/** A game with a clock the test moves by hand. */
function makeGame(overrides: Partial<GameConfig> = {}) {
  let now = 0
  let timers: { at: number; fn: () => void }[] = []
  const game = new ShopGame({
    config: {
      ...DEFAULT_CONFIG,
      timeLimit: 10,
      undoRequestChance: 0,
      pickyCustomerChance: 0,
      editsPerBanner: [1, 1],
      ...overrides,
    },
    rng: seededRng(1),
    schedule: (fn, ms) => timers.push({ at: now + ms, fn }),
  })
  game.start()
  const advance = (ms: number) => {
    const end = now + ms
    for (;;) {
      const next = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]
      if (!next) break
      timers = timers.filter((x) => x !== next)
      now = next.at
      next.fn()
    }
    now = end
  }
  const serve = () => {
    game.startOrder()
    game.apply(game.request!.command)
    expect(game.phase).toBe('thanking')
  }
  return { game, advance, serve }
}

describe('a round', () => {
  it('opens with the shop owner, and the clock waits for Start', () => {
    const { game, advance } = makeGame()
    expect(game.phase).toBe('intro')
    expect(game.person).toBe(game.shopOwner)
    expect(game.speech!.button).toBe('Start')
    advance(60_000)
    expect(game.timeRemaining).toBe(10)
    expect(game.phase).toBe('intro')

    expect(game.openShop()).toBe(true)
    expect(game.phase).toBe('leaving')
    expect(game.openShop()).toBe(false)
    advance(1000)
    expect(game.phase).toBe('greeting')
    expect(game.person).toBe(game.customer)
    expect(game.timeRemaining).toBe(9)
  })

  it('counts a customer as helped once their banner is done', () => {
    const { game, advance, serve } = makeGame()
    game.openShop()
    advance(1000)
    serve()
    expect([game.servedCount, game.customerNumber]).toEqual([1, 1])
    game.callNextCustomer()
    expect([game.servedCount, game.customerNumber]).toEqual([1, 2])
    advance(1000)
    serve()
    advance(10_000)
    expect(game.phase).toBe('gameOver')
    expect(game.speech!.text).toContain('2 customers')
  })

  it.each(['leaving', 'greeting', 'working', 'thanking'] as const)('ends when time runs out while %s', (phase) => {
    const { game, advance, serve } = makeGame()
    game.openShop()
    advance(9500)
    if (phase === 'working') game.startOrder()
    if (phase === 'thanking' || phase === 'leaving') serve()
    if (phase === 'leaving') game.callNextCustomer()
    expect(game.phase).toBe(phase)
    advance(500)
    expect(game.phase).toBe('gameOver')
    expect(game.person).toBe(game.shopOwner)
    expect(game.canEdit).toBe(false)
    expect(game.timeRemaining).toBe(0)
    // Nobody else walks in afterwards.
    advance(60_000)
    expect(game.phase).toBe('gameOver')
    expect(game.timeRemaining).toBe(0)
  })

  it('only offers another round if the teacher allows it', () => {
    const { game, advance } = makeGame()
    game.openShop()
    advance(10_000)
    expect(game.speech!.button).toBeNull()
    expect(game.openShop()).toBe(false)
  })

  it('starts over with Play again', () => {
    const { game, advance, serve } = makeGame({ showPlayAgain: true })
    game.openShop()
    advance(1000)
    serve()
    advance(10_000)
    expect(game.speech!.text).toContain('1 customer.')
    expect(game.speech!.button).toBe('Play again')
    expect(game.openShop()).toBe(true)
    expect([game.servedCount, game.customerNumber, game.timeRemaining]).toEqual([0, 1, 10])
    advance(5000)
    expect(game.phase).toBe('greeting')
    expect(game.timeRemaining).toBe(5) // one countdown, not two
  })

  it('never ends without a time limit', () => {
    const { game, advance } = makeGame({ timeLimit: 0 })
    expect(game.speech!.text).not.toContain('time runs out')
    game.openShop()
    advance(3_600_000)
    expect(game.phase).toBe('greeting')
  })

  it('leaves Redo out of the instructions when customers never ask for it', () => {
    expect(makeGame().game.speech!.text).toContain('{{redo}}')
    expect(makeGame({ redoRequestsEnabled: false }).game.speech!.text).not.toContain('{{redo}}')
  })
})
