import { describe, expect, it } from 'vitest'
import { HistoryStack } from '../HistoryStack'
import { BannerState } from '../banner/BannerState'
import { BannerEditor } from '../banner/BannerEditor'
import { computeEdit } from '../banner/computeEdit'
import { groupMarkedRuns } from '../banner/markedRuns'
import { RequestGenerator } from '../RequestGenerator'
import { fill } from '../fillTemplate'
import { seededRng } from '../random'
import { en } from '@/i18n/en'
import { isReadable, TEXT_COLOR_IDS, BACKGROUND_COLOR_IDS, contrastRatio } from '@/data/palette'
import { parseSpeech, plainSpeech } from '../speechMarkup'

const range = (s: BannerState, word: string) => {
  const start = s.text.indexOf(word)
  return { start, end: start + word.length }
}

describe('HistoryStack', () => {
  it('undoes, redoes and drops undone entries on push', () => {
    const h = new HistoryStack('base')
    h.push('a')
    h.push('b')
    h.push('c')
    expect(h.currentIndex).toBe(3)
    expect(h.undo()).toBe('c')
    expect(h.undo()).toBe('b')
    expect(h.current).toBe('a')
    expect(h.canRedo).toBe(true)
    expect(h.redo()).toBe('b')
    expect(h.push('d')).toEqual(['c'])
    expect(h.entries).toEqual(['base', 'a', 'b', 'd'])
    expect(h.canRedo).toBe(false)
  })

  it('cannot undo past the base entry', () => {
    const h = new HistoryStack('base')
    expect(h.undo()).toBeNull()
    expect(h.redo()).toBeNull()
    expect(h.current).toBe('base')
  })
})

describe('BannerState', () => {
  const s = BannerState.fromText('Happy Birthday, Flappy!')

  it('finds words without punctuation', () => {
    expect(s.words.map((w) => w.text)).toEqual(['Happy', 'Birthday', 'Flappy'])
  })

  it('ignores spaces and punctuation when comparing', () => {
    const a = s.withFormat(range(s, 'Flappy'), { bold: true })
    const b = s.withFormat(range(s, ' Flappy!'), { bold: true })
    expect(a.equals(b)).toBe(true)
  })

  it('treats a partial word as different', () => {
    const a = s.withFormat(range(s, 'Flappy'), { bold: true })
    const b = s.withFormat(range(s, 'Flapp'), { bold: true })
    expect(a.equals(b)).toBe(false)
    expect(a.diff(b)).toEqual([{ property: 'bold', indices: [range(s, 'Flappy').end - 1] }])
  })

  it('merges runs', () => {
    const a = s.withFormat(range(s, 'Flappy'), { bold: true })
    expect(a.runs().map((r) => r.text)).toEqual(['Happy Birthday, ', 'Flappy', '!'])
  })
})

describe('groupMarkedRuns', () => {
  const s = BannerState.fromText('Go Team Go')
  const half = s.withFormat(range(s, 'Team'), { bold: true })
  const summary = (groups: ReturnType<typeof groupMarkedRuns>) =>
    groups.map((g) => [g.marked, g.runs.map((r) => r.text)])

  it('gives one group per run when nothing is marked', () => {
    expect(summary(groupMarkedRuns(half, []))).toEqual([[false, ['Go ']], [false, ['Team']], [false, [' Go']]])
  })

  it('splits runs at marks, and groups marked neighbours with different formatting', () => {
    expect(summary(groupMarkedRuns(half, [{ start: 1, end: 5 }]))).toEqual([
      [false, ['G']],
      [true, ['o ', 'Te']],
      [false, ['am']],
      [false, [' Go']],
    ])
  })
})

describe('toggle rules', () => {
  const s = BannerState.fromText('Go Team Go')

  it('bolds a mixed selection, unbolds an all-bold one', () => {
    const half = s.withFormat(range(s, 'Team'), { bold: true })
    const all = computeEdit(half, { kind: 'bold', range: s.fullRange })!
    expect(all.edit.value).toBe(true)
    expect(all.state.everyHas(s.fullRange, 'bold', true)).toBe(true)
    const off = computeEdit(all.state, { kind: 'bold', range: s.fullRange })!
    expect(off.edit.value).toBe(false)
  })

  it('returns null for edits that change nothing', () => {
    expect(computeEdit(s, { kind: 'font', range: s.fullRange, value: 'plain' })).toBeNull()
    expect(computeEdit(s, { kind: 'bold', range: { start: 2, end: 2 } })).toBeNull()
  })
})

describe('BannerEditor', () => {
  it('reports dropped entries when editing after undo', () => {
    const e = new BannerEditor(BannerState.fromText('Hi there'))
    const events: string[] = []
    e.on((ev) => events.push(ev.type === 'edit' ? `edit(${ev.dropped.length})` : ev.type))
    e.apply({ kind: 'bold', range: { start: 0, end: 2 } })
    e.apply({ kind: 'italic', range: { start: 0, end: 2 } })
    e.undo()
    e.undo()
    e.apply({ kind: 'underline', range: { start: 0, end: 2 } })
    expect(events).toEqual(['edit(0)', 'edit(0)', 'undo', 'undo', 'edit(2)'])
    expect(e.entries).toHaveLength(2)
  })
})

describe('RequestGenerator', () => {
  it('always makes requests that change the banner and avoid hidden text', () => {
    const gen = new RequestGenerator(en, seededRng(42))
    let state = BannerState.fromText('Happy Birthday, Flappy!')
    for (let i = 0; i < 200; i++) {
      const r = gen.next(state)
      expect(r.expectedState.equals(state)).toBe(false)
      const bg = r.expectedState.background
      expect(r.expectedState.significantIndices().every((j) => isReadable(r.expectedState.chars[j]!.format.textColor, bg))).toBe(true)
      state = r.expectedState
    }
  })
})

describe('speech markup', () => {
  it('splits target words and change words', () => {
    expect(parseSpeech('Perfect! Make **Flappy** [[purple]]!')).toEqual([
      { text: 'Perfect! Make ', style: 'plain' },
      { text: 'Flappy', style: 'target' },
      { text: ' ', style: 'plain' },
      { text: 'purple', style: 'change' },
      { text: '!', style: 'plain' },
    ])
    expect(plainSpeech('[[Underline]] the word **Go**!')).toBe('Underline the word Go!')
  })

  it('every request template marks the change so students can see it', () => {
    for (const [kind, t] of Object.entries(en.dialogue.requestTemplates)) {
      for (const line of [...t.whole, ...t.word]) {
        expect(parseSpeech(line).some((p) => p.style === 'change'), `${kind}: ${line}`).toBe(true)
      }
      for (const line of t.word) expect(line, `${kind}: ${line}`).toContain('**{word}**')
    }
  })
})

describe('palette', () => {
  it('has no white text and no black background', () => {
    expect(TEXT_COLOR_IDS).not.toContain('white')
    expect(BACKGROUND_COLOR_IDS).not.toContain('black')
  })

  it('makes same-color text readable on its own background (except yellow)', () => {
    for (const id of TEXT_COLOR_IDS) {
      if (id === 'black' || id === 'yellow') continue
      expect(isReadable(id, id as never), id).toBe(true)
    }
    expect(isReadable('yellow', 'yellow')).toBe(false)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
  })
})

describe('undo/redo button markers', () => {
  it('parses {{undo}} and {{redo}} as buttons', () => {
    expect(parseSpeech('{{undo}} it, then {{redo}}!')).toEqual([
      { style: 'button', button: 'undo' },
      { style: 'plain', text: ' it, then ' },
      { style: 'button', button: 'redo' },
      { style: 'plain', text: '!' },
    ])
    expect(plainSpeech('{{undo}} that!', { undo: 'Undo', redo: 'Redo' })).toBe('Undo that!')
  })

  it('fill() leaves button markers alone', () => {
    expect(fill('I wanted {target}. {{undo}}!', { target: '**Bob**', undo: 'X' })).toBe('I wanted **Bob**. {{undo}}!')
  })

  it('every dialogue line that says undo/redo uses the button marker', () => {
    const lines = JSON.stringify(en.dialogue).match(/"[^"]*"/g) ?? []
    expect(lines.filter((l) => /\b(undo|redo)\b/i.test(l.replace(/\{\{(undo|redo)\}\}/g, '')))).toEqual([])
  })
})
