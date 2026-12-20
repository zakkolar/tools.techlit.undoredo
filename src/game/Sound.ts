/**
 * Tiny sound effects generated with the Web Audio API (no audio files needed).
 */
export type SoundName = 'alert' | 'undo' | 'redo' | 'edit' | 'crumple' | 'correct' | 'done'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(
  ac: AudioContext,
  { from, to = from, start = 0, duration, type = 'sine', volume = 0.15 }: {
    from: number
    to?: number
    start?: number
    duration: number
    type?: OscillatorType
    volume?: number
  },
) {
  const t0 = ac.currentTime + start
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t0)
  osc.frequency.exponentialRampToValueAtTime(to, t0 + duration)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(gain).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

function noise(ac: AudioContext, duration: number, volume = 0.08) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  src.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = 2500
  gain.gain.value = volume
  src.connect(filter).connect(gain).connect(ac.destination)
  src.start()
}

export function playSound(name: SoundName): void {
  const ac = audio()
  if (!ac) return
  switch (name) {
    case 'alert': // boing-boing
      tone(ac, { from: 300, to: 700, duration: 0.12, type: 'square', volume: 0.06 })
      tone(ac, { from: 300, to: 800, start: 0.14, duration: 0.14, type: 'square', volume: 0.06 })
      break
    case 'undo': // whoosh down
      tone(ac, { from: 700, to: 250, duration: 0.18, type: 'triangle' })
      break
    case 'redo': // whoosh up
      tone(ac, { from: 250, to: 700, duration: 0.18, type: 'triangle' })
      break
    case 'edit': // soft pop
      tone(ac, { from: 500, to: 900, duration: 0.07, type: 'sine', volume: 0.1 })
      break
    case 'crumple':
      noise(ac, 0.25)
      break
    case 'correct': // ding
      tone(ac, { from: 880, duration: 0.25, volume: 0.12 })
      tone(ac, { from: 1320, start: 0.08, duration: 0.3, volume: 0.1 })
      break
    case 'done': // ta-da
      ;[523, 659, 784, 1047].forEach((f, i) =>
        tone(ac, { from: f, start: i * 0.1, duration: 0.3, type: 'triangle', volume: 0.12 }),
      )
      break
  }
}
