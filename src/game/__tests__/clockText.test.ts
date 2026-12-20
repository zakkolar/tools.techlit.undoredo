import { expect, it } from 'vitest'
import { clockText } from '../clockText'

it('shows minutes and seconds, keeping the same width', () => {
  expect(clockText(180)).toBe('3:00')
  expect(clockText(9)).toBe('0:09')
  expect(clockText(599, clockText(600).length)).toBe('09:59')
})
