import { describe, expect, it } from 'vitest'
import manifest from '../../../public/customize/undoredo.json'
import { configFromHash, DEFAULT_CONFIG, isGameHash } from '../config'

describe('configFromHash', () => {
  it('uses the defaults for #play', () => {
    expect(configFromHash('#play')).toEqual(DEFAULT_CONFIG)
  })

  it('reads every setting', () => {
    const hash =
      '#timeLimit=0&showPlayAgain=true&useSound=false&undoChance=100&redoEnabled=false&redoChance=25&pickyChance=0&pickyAfterEdits=3&minEdits=2&maxEdits=8'
    expect(configFromHash(hash)).toEqual({
      ...DEFAULT_CONFIG,
      timeLimit: 0,
      showPlayAgain: true,
      soundEnabled: false,
      undoRequestChance: 1,
      redoRequestsEnabled: false,
      redoAfterUndoChance: 0.25,
      pickyCustomerChance: 0,
      pickyAfterEdits: 3,
      editsPerBanner: [2, 8],
    })
  })

  it('copes with bad values', () => {
    expect(configFromHash('#timeLimit=abc&undoChance=&minEdits=x&useSound=')).toEqual(DEFAULT_CONFIG)
    const config = configFromHash('#timeLimit=-5&undoChance=250&pickyChance=-1&minEdits=9&maxEdits=3&pickyAfterEdits=0')
    expect(config).toMatchObject({
      timeLimit: 0,
      undoRequestChance: 1,
      pickyCustomerChance: 0,
      pickyAfterEdits: 1,
      editsPerBanner: [9, 9],
    })
    expect(configFromHash('#minEdits=0&maxEdits=0').editsPerBanner).toEqual([1, 1])
  })

  it('matches the defaults in the customize manifest', () => {
    const settings = manifest.fields.filter((f) => 'key' in f)
    for (const { key, default: value } of settings) {
      expect(configFromHash(`#${key}=${value}`), key).toEqual(DEFAULT_CONFIG)
      // A different value changes something, so the key is one the game reads.
      const other = typeof value === 'boolean' ? !value : value! + 1
      expect(configFromHash(`#${key}=${other}`), key).not.toEqual(DEFAULT_CONFIG)
    }
    expect(settings).toHaveLength(10)
  })
})

it('shows the game for any hash, and the overview without one', () => {
  expect(isGameHash('')).toBe(false)
  expect(isGameHash('#')).toBe(false)
  expect(isGameHash('#play')).toBe(true)
  expect(isGameHash('#timeLimit=60')).toBe(true)
})
