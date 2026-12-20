import { describe, expect, it } from 'vitest'
import { ShopGame } from '../ShopGame'
import { DEFAULT_CONFIG, type GameConfig } from '../config'
import { seededRng } from '../random'
import { en } from '@/i18n/en'
import type { EditCommand } from '../banner/Edit'
import type { WordRange } from '../banner/BannerState'
import type { BackgroundColorId } from '@/data/palette'

function makeGame(overrides: Partial<GameConfig> = {}, seed = 1) {
  const tasks: (() => void)[] = []
  const game = new ShopGame({
    config: { ...DEFAULT_CONFIG, timeLimit: 0, undoRequestChance: 0, redoAfterUndoChance: 0, pickyCustomerChance: 0, ...overrides },
    rng: seededRng(seed),
    schedule: (fn) => tasks.push(fn),
  })
  const flush = () => {
    while (tasks.length) tasks.shift()!()
  }
  game.start()
  game.openShop()
  flush()
  game.startOrder()
  return { game, flush }
}

/** Does exactly what the customer asked. */
function doRequest(game: ShopGame) {
  expect(game.apply(game.request!.command)).toBe(true)
}

/** Does something the customer definitely didn't ask for. */
function wrongEdit(game: ShopGame): EditCommand {
  const kind = game.request!.kind
  const range = game.editor.state.fullRange
  const cmd: EditCommand =
    kind === 'italic' ? { kind: 'bold', range } : { kind: 'italic', range }
  // Make sure it's really wrong (e.g. italic might already be everywhere).
  game.apply(cmd)
  return cmd
}

const openerMoods = (game: ShopGame) => game.speech!.openers.map((o) => o.mood)

/** Plays games (doing each request correctly) until `match` likes the current request. */
function findRequest(match: (game: ShopGame) => boolean): ShopGame {
  for (let seed = 1; seed < 2000; seed++) {
    const { game } = makeGame({}, seed)
    for (let i = 0; i < 5 && game.phase === 'working'; i++) {
      if (match(game)) return game
      game.apply(game.request!.command)
    }
  }
  throw new Error('no matching request found')
}

const otherWord = (game: ShopGame, test: (w: WordRange) => boolean = () => true) =>
  game.editor.state.words.find((w) => w.start !== game.request!.word?.start && w.text.length > 1 && test(w))

describe('ShopGame', () => {
  it('greets first: no request and no editing until the student clicks start', () => {
    const game = new ShopGame({ rng: seededRng(3), schedule: (fn, ms) => ms === DEFAULT_CONFIG.leaveMs && fn() })
    game.start()
    game.openShop()
    expect(game.phase).toBe('greeting')
    expect(game.request).toBeNull()
    expect(game.speech!.text).toBe(game.customer!.intro)
    expect(game.speech!.button).toBeTruthy()
    expect(game.apply({ kind: 'bold', range: game.editor.state.fullRange })).toBe(false)
    expect(game.undo()).toBe(false)
    expect(game.startOrder()).toBe(true)
    expect(game.phase).toBe('working')
    expect(game.speech!.button).toBeNull()
    expect(game.speech!.text).toBe(game.request!.text)
    expect(game.startOrder()).toBe(false)
  })

  it('serves a customer when every request is done correctly', () => {
    const { game, flush } = makeGame()
    const first = game.customer!.id
    for (let i = 0; i < game.totalEdits - 1; i++) {
      doRequest(game)
      expect(game.goal).toBe('edit')
    }
    doRequest(game)
    expect(game.phase).toBe('thanking')
    expect(game.apply({ kind: 'bold', range: game.editor.state.fullRange })).toBe(false) // locked
    flush()
    // Waits for the student: no automatic timer.
    expect(game.phase).toBe('thanking')
    expect(game.customer!.id).toBe(first)
    expect(game.callNextCustomer()).toBe(true)
    expect(game.phase).toBe('leaving')
    expect(game.callNextCustomer()).toBe(false)
    flush()
    expect(game.servedCount).toBe(1)
    expect(game.customer!.id).not.toBe(first)
    expect(game.editor.entries).toHaveLength(1)
    expect(game.phase).toBe('greeting')
  })

  it('asks for an undo after a mistake, then re-asks the same request', () => {
    const { game } = makeGame()
    const request = game.request
    wrongEdit(game)
    expect(game.goal).toBe('undoMistake')
    expect(openerMoods(game)).toEqual(['urgent'])
    game.undo()
    expect(game.goal).toBe('edit')
    expect(game.request).toBe(request)
    expect(game.speech!.text).toContain(request!.text)
  })

  it('accepts fixing a mistake by hand', () => {
    const { game } = makeGame()
    const cmd = wrongEdit(game)
    expect(game.goal).toBe('undoMistake')
    game.apply(cmd) // toggle it back off by hand
    expect(game.goal).toBe('edit')
    expect(game.editor.entries).toHaveLength(3)
  })

  it('starts a new task (clearing the selection) after a correct edit, but not during a mistake', () => {
    const { game } = makeGame()
    const before = game.taskSeq
    wrongEdit(game)
    expect(game.taskSeq).toBe(before)
    game.undo()
    expect(game.goal).toBe('edit')
    expect(game.taskSeq).toBe(before)
    doRequest(game)
    expect(game.taskSeq).toBeGreaterThan(before)
  })

  it('starts a new task at a change of mind, at the request after it, and when the banner is done', () => {
    const { game } = makeGame({ undoRequestChance: 1 })
    let last = game.taskSeq
    const expectNewTask = () => {
      expect(game.taskSeq).toBeGreaterThan(last)
      last = game.taskSeq
    }
    doRequest(game)
    expect(game.goal).toBe('undoChangeOfMind')
    expectNewTask()
    game.undo()
    expect(game.goal).toBe('edit')
    expectNewTask()
    while (game.phase === 'working') {
      if (game.goal === 'undoChangeOfMind') game.undo()
      else doRequest(game)
      expectNewTask()
    }
    expect(game.phase).toBe('thanking')
  })

  it('gives partial-word feedback', () => {
    for (let seed = 1; seed < 200; seed++) {
      const { game } = makeGame({}, seed)
      const r = game.request!
      if (!r.word || r.word.text.length < 3 || r.kind === 'background') continue
      const command = { ...r.command, range: { start: r.word.start, end: r.word.end - 1 } } as EditCommand
      game.apply(command)
      expect(game.goal).toBe('undoMistake')
      expect(game.speech!.text).toMatch(/missed some letters/)
      return
    }
    throw new Error('no word request found')
  })

  it('handles change of mind: undo, then redo', () => {
    const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1 })
    doRequest(game)
    expect(game.goal).toBe('undoChangeOfMind')
    expect(game.editsDone).toBe(1)
    game.undo()
    expect(game.goal).toBe('redo')
    game.redo()
    expect(game.goal).toBe('edit')
    expect(game.editsDone).toBe(1)
  })

  it('opens a change of mind with praise and thinking, never the mistake exclamation', () => {
    const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1 })
    doRequest(game)
    expect(game.goal).toBe('undoChangeOfMind')
    expect(openerMoods(game)).toEqual(['happy', 'thinking'])
    expect(game.speech!.mood).toBe('thinking')
    expect(game.speech!.cue).toBe('correct')
    game.undo()
    expect(game.goal).toBe('redo')
    expect(openerMoods(game)).toEqual(['happy', 'thinking'])

    const { game: picky } = makeGame({ pickyCustomerChance: 1, pickyAfterEdits: 1 })
    doRequest(picky)
    expect(picky.goal).toBe('undoAll')
    expect(openerMoods(picky)).toEqual(['happy', 'thinking'])
  })

  /** Plays one customer perfectly, counting what they ask for. */
  function playCustomer(overrides: Partial<GameConfig>, seed: number) {
    const { game } = makeGame(overrides, seed)
    const asked = { edits: 0, undos: 0, redos: 0, startOvers: 0 }
    for (let i = 0; game.phase === 'working'; i++) {
      if (i > 100) throw new Error('the customer never finished')
      if (game.goal === 'edit') (asked.edits++, doRequest(game))
      else if (game.goal === 'undoChangeOfMind') (asked.undos++, game.undo())
      else if (game.goal === 'redo') (asked.redos++, game.redo())
      else if (game.goal === 'undoAll') {
        asked.startOvers++
        while (game.goal === 'undoAll') game.undo()
      }
    }
    expect(game.editor.state.equals(game.editor.original)).toBe(false) // never a blank banner
    return asked
  }

  it('counts undone edits toward editsPerBanner, and keeps the last edit', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const always: Partial<GameConfig> = { editsPerBanner: [4, 4], undoRequestChance: 1, redoAfterUndoChance: 1 }
      expect(playCustomer({ editsPerBanner: [4, 4] }, seed)).toEqual({ edits: 4, undos: 0, redos: 0, startOvers: 0 })
      expect(playCustomer(always, seed)).toEqual({ edits: 4, undos: 3, redos: 3, startOvers: 0 })
      expect(playCustomer({ ...always, redoAfterUndoChance: 0 }, seed)).toEqual({ edits: 4, undos: 3, redos: 0, startOvers: 0 })
      expect(playCustomer({ editsPerBanner: [4, 4], pickyCustomerChance: 1 }, seed)).toEqual({ edits: 4, undos: 0, redos: 0, startOvers: 1 })
      expect(playCustomer({ ...always, pickyCustomerChance: 1 }, seed)).toMatchObject({ edits: 4, startOvers: 1 })
    }
  })

  it('treats an undo nobody asked for as a mistake', () => {
    const { game } = makeGame({ editsPerBanner: [5, 5] })
    doRequest(game)
    game.undo()
    expect(game.goal).toBe('restore')
    expect(openerMoods(game)).toEqual(['urgent'])
  })

  it('never asks for a redo that the Redo button cannot do (change taken off by hand)', () => {
    let checked = 0
    for (let seed = 1; seed <= 60; seed++) {
      const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1 }, seed)
      const command = game.request!.command
      if (command.kind !== 'bold' && command.kind !== 'italic' && command.kind !== 'underline') continue
      doRequest(game)
      game.apply(command) // clicks the same button again instead of undoing
      expect(game.editor.canRedo).toBe(false)
      expect(game.goal).toBe('edit') // accepted, and on to a new request
      checked++
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('names the edit to bring back when asking for a redo', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 60; seed++) {
      const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1 }, seed)
      const command = game.request!.command
      doRequest(game)
      game.undo()
      expect(game.goal).toBe('redo')
      const name =
        command.kind === 'font' ? en.fontNames[command.value]
        : command.kind === 'textColor' || command.kind === 'background' ? en.colorNames[command.value]
        : en.dialogue.toggleNames[command.kind]
      // Not the exact sentence, so the wording in dialogue.ts can change freely.
      expect(game.speech!.text).toContain(`[[${name}]]`)
      expect(game.speech!.text).toContain('{{redo}}')
      expect(game.speech!.highlight).toEqual(command) // so the word is shown with the change applied
      seen.add(command.kind)
    }
    expect(seen.size).toBe(6)
  })

  it('handles change of mind without redo: asks for something different', () => {
    const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 0 })
    const firstKind = game.request!.kind
    doRequest(game)
    game.undo()
    expect(game.goal).toBe('edit')
    expect(game.request!.kind).not.toBe(firstKind)
    expect(game.editsDone).toBe(1)
  })

  it('super picky customer: undo everything, then start fresh', () => {
    const { game } = makeGame({ pickyCustomerChance: 1, pickyAfterEdits: 2, editsPerBanner: [5, 5] })
    doRequest(game)
    doRequest(game)
    expect(game.goal).toBe('undoAll')
    game.undo()
    expect(game.goal).toBe('undoAll')
    game.undo()
    expect(game.goal).toBe('edit')
    expect(game.editsDone).toBe(2)
    // Only once per customer.
    doRequest(game)
    doRequest(game)
    expect(game.goal).toBe('edit')
  })

  it('with redo requests OFF: never asks to redo after a change of mind, but still asks to put back a mistaken undo', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1, redoRequestsEnabled: false }, seed)
      doRequest(game)
      expect(game.goal).toBe('undoChangeOfMind')
      game.undo()
      expect(game.goal).toBe('edit') // a new request, not a redo
    }
    const { game } = makeGame({ redoRequestsEnabled: false, editsPerBanner: [5, 5] })
    doRequest(game)
    game.undo() // not asked for
    expect(game.goal).toBe('restore')
    expect(en.dialogue.restoreRequests).toContain(game.speech!.text)
  })

  it('mistake, undo too far, redo back, then redo the mistake again: asks to UNDO it', () => {
    const { game } = makeGame({ editsPerBanner: [5, 5] })
    doRequest(game) // a finished edit, so there's something to undo too far
    wrongEdit(game) // makes the mistake
    expect(game.goal).toBe('undoMistake')
    game.undo() // back to before the mistake: the request again
    expect(game.goal).toBe('edit')
    game.undo() // too far
    expect(game.goal).toBe('restore')
    game.redo() // back to before the mistake
    expect(game.goal).toBe('edit')
    game.redo() // the mistake again
    expect(game.goal).toBe('undoMistake')
    expect(game.mistakeMarks).not.toBeNull()
    expect(en.dialogue.restoreRequests).not.toContain(game.speech!.text)
    game.undo()
    expect(game.goal).toBe('edit')
  })

  it('never gets stuck when a new edit erases the redo the customer wanted (unasked undo)', () => {
    const { game } = makeGame()
    doRequest(game)
    expect(game.editsDone).toBe(1)
    game.undo()
    expect(game.goal).toBe('restore')
    // A new edit throws away the redo steps, so redo can't fix it any more.
    game.apply({ kind: 'background', value: game.editor.state.background === 'pink' ? 'blue' : 'pink' })
    expect(game.editor.canRedo).toBe(false)
    expect(game.goal).toBe('undoAll')
    expect(openerMoods(game)).toEqual(['thinking'])
    // Undo back to the original banner...
    while (game.editor.canUndo) game.undo()
    // ...and the customer carries on, keeping the student's progress (option B).
    expect(game.goal).toBe('edit')
    expect(game.editsDone).toBe(1)
  })

  it('never gets stuck when a new edit erases the redo the customer asked for (change of mind)', () => {
    const { game } = makeGame({ undoRequestChance: 1, redoAfterUndoChance: 1 })
    doRequest(game)
    game.undo()
    expect(game.goal).toBe('redo')
    game.apply({ kind: 'background', value: game.editor.state.background === 'pink' ? 'blue' : 'pink' })
    expect(game.goal).toBe('undoAll')
    while (game.editor.canUndo) game.undo()
    expect(game.goal).toBe('edit')
    expect(game.editsDone).toBe(1)
  })

  it('tells the student to keep undoing after an extra edit, then accepts the undos', () => {
    const { game } = makeGame()
    const request = game.request!
    wrongEdit(game)
    expect(game.goal).toBe('undoMistake')
    const feedback = game.speech!.id
    game.apply({ kind: 'background', value: game.editor.state.background === 'pink' ? 'blue' : 'pink' })
    expect(game.goal).toBe('undoMistake')
    expect(game.speech!.id).not.toBe(feedback)
    expect(game.speech!.text).toMatch(/undo/i)
    game.undo()
    expect(game.goal).toBe('undoMistake')
    game.undo()
    expect(game.goal).toBe('edit')
    expect(game.request).toBe(request)
  })

  it('says "wrong way" when the student undoes while the customer wants a redo', () => {
    const { game } = makeGame()
    doRequest(game)
    doRequest(game)
    game.undo()
    expect(game.goal).toBe('restore')
    const asked = game.speech!.id
    game.undo()
    expect(game.goal).toBe('restore')
    expect(game.speech!.id).not.toBe(asked)
    expect(game.speech!.text).toMatch(/redo/i)
    game.redo()
    game.redo()
    expect(game.goal).toBe('edit')
  })

  it('random clicking never leaves the customer wanting something undo/redo cannot reach', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { game, flush } = makeGame({ undoRequestChance: 0.4, redoAfterUndoChance: 0.5, pickyCustomerChance: 0.3 }, seed)
      const rng = seededRng(seed * 7919)
      for (let step = 0; step < 400; step++) {
        const roll = rng()
        const range = game.editor.state.fullRange
        const start = Math.floor(rng() * range.end)
        const end = start + 1 + Math.floor(rng() * (range.end - start))
        if (game.phase === 'greeting') game.startOrder()
        else if (game.phase === 'thanking') game.callNextCustomer()
        else if (roll < 0.25 && game.request) game.apply(game.request.command)
        else if (roll < 0.45) game.undo()
        else if (roll < 0.6) game.redo()
        else if (roll < 0.8) game.apply({ kind: 'bold', range: { start, end } })
        else game.apply({ kind: 'background', value: rng() < 0.5 ? 'pink' : 'green' })
        flush()
        const distance = (game as unknown as { distanceToTarget(): number | null | undefined }).distanceToTarget()
        expect(distance === undefined || distance !== null, `seed ${seed} step ${step} goal ${game.goal}`).toBe(true)
      }
    }
  })

  describe('mistake feedback', () => {
    it('wrong word that was already bold: talks about the word, not the bold', () => {
      const game = findRequest(
        (g) => g.request!.kind === 'bold' && !!g.request!.word && !!otherWord(g, (w) => g.editor.state.everyHas(w, 'bold', true)),
      )
      const wrong = otherWord(game, (w) => game.editor.state.everyHas(w, 'bold', true))!
      game.apply({ kind: 'bold', range: wrong })
      expect(game.speech!.text).toBe(`Not THAT part! I wanted **${game.request!.word!.text}**. {{undo}} and try again!`)
    })

    it('wrong word AND wrong color: the word comes first', () => {
      const game = findRequest((g) => g.request!.kind === 'textColor' && !!g.request!.word && !!otherWord(g))
      const asked = game.request!.command as { value: string }
      game.apply({ kind: 'textColor', range: otherWord(game)!, value: asked.value === 'red' ? 'blue' : 'red' })
      expect(game.speech!.text).toMatch(/^Not THAT part!/)
    })

    it('right word, wrong color', () => {
      const game = findRequest((g) => g.request!.kind === 'textColor' && !!g.request!.word)
      const asked = game.request!.command as { value: string }
      game.apply({ kind: 'textColor', range: game.request!.word!, value: asked.value === 'red' ? 'blue' : 'red' })
      expect(game.speech!.text).toBe(en.dialogue.wrongValueFeedback.textColor)
    })

    it('text color instead of background (right color): says it was the wrong part, names the color', () => {
      const game = findRequest((g) => g.request!.kind === 'background')
      const asked = game.request!.command as { value: BackgroundColorId }
      game.apply({ kind: 'textColor', range: game.editor.state.fullRange, value: asked.value === 'white' ? 'black' : asked.value })
      const color = en.colorNames[asked.value]
      expect(game.speech!.text).toBe(en.dialogue.colorAreaFeedback.textColor.replace('{color}', color))
      expect(game.speech!.highlight).toEqual(game.request!.command)
    })

    it('background instead of text color: says it was the wrong part', () => {
      const game = findRequest(({ request }) => request!.command.kind === 'textColor' && request!.command.value !== 'black')
      const asked = game.request!.command as { kind: 'textColor'; value: 'red' }
      const bg = asked.value === game.editor.state.background ? 'white' : asked.value
      game.apply({ kind: 'background', value: bg === game.editor.state.background ? 'blue' : bg })
      expect(game.speech!.text).toBe(en.dialogue.colorAreaFeedback.background.replace('{color}', en.colorNames[asked.value]))
    })

    it('background, wrong color: says the background color is wrong', () => {
      const game = findRequest((g) => g.request!.kind === 'background')
      const asked = game.request!.command as { value: string }
      const now = game.editor.state.background
      const other = (['blue', 'green', 'pink'] as const).find((c) => c !== asked.value && c !== now)!
      game.apply({ kind: 'background', value: other })
      expect(game.speech!.text).toBe(en.dialogue.wrongValueFeedback.background)
    })

    it('a color change when bold was asked: not "wrong color"', () => {
      const game = findRequest((g) => g.request!.kind === 'bold')
      game.apply({ kind: 'textColor', range: game.editor.state.fullRange, value: 'purple' })
      expect(game.speech!.text).toBe(en.dialogue.mistakeFeedback.textColor)
    })

    it('right word plus extra: too much', () => {
      const game = findRequest((g) => g.request!.kind === 'italic' && !!g.request!.word && !!otherWord(g))
      const target = game.request!.word!
      const extra = otherWord(game)!
      game.apply({ kind: 'italic', range: { start: Math.min(target.start, extra.start), end: Math.max(target.end, extra.end) } })
      expect(game.speech!.text).toMatch(/^Too much!/)
    })

    it('clicking Bold on an already-bold word during a whole-sign bold request: turned it off', () => {
      const game = findRequest(
        (g) => g.request!.kind === 'bold' && !g.request!.word && !!otherWord(g, (w) => g.editor.state.everyHas(w, 'bold', true)),
      )
      game.apply({ kind: 'bold', range: otherWord(game, (w) => game.editor.state.everyHas(w, 'bold', true))! })
      expect(game.speech!.text).toBe(en.dialogue.turnedOffFeedback.bold)
    })

    it('removing a different formatting (underline off when bold was asked): says it was taken off', () => {
      const game = findRequest(
        (g) => g.request!.kind === 'bold' && !!otherWord(g, (w) => g.editor.state.everyHas(w, 'underline', true)),
      )
      game.apply({ kind: 'underline', range: otherWord(game, (w) => game.editor.state.everyHas(w, 'underline', true))! })
      expect(game.speech!.text).toBe(en.dialogue.turnedOffFeedback.underline)
    })

    it('adding a different formatting: says it was not asked for', () => {
      const game = findRequest((g) => g.request!.kind === 'bold' && !g.editor.state.everyHas(g.editor.state.fullRange, 'underline', true))
      game.apply({ kind: 'underline', range: game.editor.state.fullRange })
      expect(game.speech!.text).toBe(en.dialogue.mistakeFeedback.underline)
    })

    it('marks exactly the changed letters, and clears the marks on the next action', () => {
      const game = findRequest((g) => g.request!.kind === 'bold' && !!g.request!.word && !!otherWord(g))
      const wrong = otherWord(game)!
      game.apply({ kind: 'bold', range: wrong })
      expect(game.mistakeMarks).toEqual({ ranges: [{ start: wrong.start, end: wrong.end }], background: false })
      game.undo()
      expect(game.mistakeMarks).toBeNull()
    })

    it('marks the background when the background was the mistake', () => {
      const game = findRequest((g) => g.request!.kind !== 'background')
      game.apply({ kind: 'background', value: game.editor.state.background === 'pink' ? 'blue' : 'pink' })
      expect(game.mistakeMarks).toEqual({ ranges: [], background: true })
    })
  })

  it('asks the student to put back an edit they undid on their own', () => {
    const { game } = makeGame()
    doRequest(game)
    game.undo()
    expect(game.goal).toBe('restore')
    game.redo()
    expect(game.goal).toBe('edit')
  })
})
