import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addRingTime, idleRing, pauseRing, resumeRing, startRing, type RingState } from '../../engine/ring'

/** Ring timer state. Kept on this device only (localStorage), not synced: a timer belongs to the phone in your hand. */
interface RingStore extends RingState {
  /** Last custom length in minutes, remembered for next time. */
  lastCustomMin: number
  start: (minutes: number) => void
  pause: () => void
  resume: () => void
  add: (sec: number) => void
  finish: () => void
  reset: () => void
  setCustom: (min: number) => void
}

const pick = (s: RingStore): RingState => ({ status: s.status, durationSec: s.durationSec, endsAt: s.endsAt, leftSec: s.leftSec, startedAt: s.startedAt })

export const useRing = create<RingStore>()(
  persist(
    (set, get) => ({
      ...idleRing(),
      lastCustomMin: 25,
      start: (minutes) => {
        unlockAudio()
        set(startRing(minutes, Date.now()))
      },
      pause: () => set(pauseRing(pick(get()), Date.now())),
      resume: () => {
        unlockAudio()
        set(resumeRing(pick(get()), Date.now()))
      },
      add: (sec) => set(addRingTime(pick(get()), sec, Date.now())),
      finish: () => set({ status: 'done', endsAt: null, leftSec: 0 }),
      reset: () => set(idleRing()),
      setCustom: (min) => set({ lastCustomMin: min }),
    }),
    { name: 'becoming-ring', version: 1 },
  ),
)

// ── Sound ────────────────────────────────────────────────────────────────────
// Phones only allow audio after a tap, so the context is created on Start.
let audio: AudioContext | null = null

function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    audio ??= new AC()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    /* no audio on this browser */
  }
}

/** Three short bright chimes. */
export function chime() {
  try {
    unlockAudio()
    if (!audio) return
    const t0 = audio.currentTime + 0.05
    ;[0, 0.35, 0.7].forEach((off, i) => {
      const o = audio!.createOscillator()
      const g = audio!.createGain()
      o.type = 'sine'
      o.frequency.value = i === 2 ? 1320 : 988
      g.gain.setValueAtTime(0.0001, t0 + off)
      g.gain.exponentialRampToValueAtTime(0.35, t0 + off + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.3)
      o.connect(g).connect(audio!.destination)
      o.start(t0 + off)
      o.stop(t0 + off + 0.32)
    })
  } catch {
    /* ignore */
  }
  try {
    navigator.vibrate?.([200, 100, 200, 100, 400])
  } catch {
    /* ignore */
  }
}
