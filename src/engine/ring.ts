/**
 * Ring: a plain countdown timer. Pure state functions; the clock lives in endsAt,
 * so the countdown stays right after the phone sleeps or the app reloads.
 */
export type RingStatus = 'idle' | 'running' | 'paused' | 'done'

export interface RingState {
  status: RingStatus
  /** Total length of this round, seconds (grows with +1 min). */
  durationSec: number
  /** Epoch ms the round ends (running only). */
  endsAt: number | null
  /** Seconds left when paused. */
  leftSec: number
  /** Epoch ms the round started: identifies the round (XP is awarded once per round). */
  startedAt: number | null
}

export const RING_PRESETS = [
  { min: 5, label: '5' },
  { min: 10, label: '10' },
  { min: 15, label: '15' },
  { min: 30, label: '30' },
  { min: 60, label: '1 ชม.' },
  { min: 120, label: '2 ชม.' },
] as const

/** Longest custom round: 12 hours. */
export const RING_MAX_MIN = 12 * 60

export const idleRing = (): RingState => ({ status: 'idle', durationSec: 0, endsAt: null, leftSec: 0, startedAt: null })

export function startRing(minutes: number, now: number): RingState {
  const min = Math.min(RING_MAX_MIN, Math.max(1, Math.round(minutes)))
  const durationSec = min * 60
  return { status: 'running', durationSec, endsAt: now + durationSec * 1000, leftSec: durationSec, startedAt: now }
}

/** Whole seconds left (never below 0). */
export function ringLeft(s: RingState, now: number): number {
  if (s.status === 'running' && s.endsAt !== null) return Math.max(0, Math.ceil((s.endsAt - now) / 1000))
  if (s.status === 'paused') return s.leftSec
  return 0
}

export function pauseRing(s: RingState, now: number): RingState {
  if (s.status !== 'running') return s
  return { ...s, status: 'paused', leftSec: ringLeft(s, now), endsAt: null }
}

export function resumeRing(s: RingState, now: number): RingState {
  if (s.status !== 'paused') return s
  return { ...s, status: 'running', endsAt: now + s.leftSec * 1000 }
}

/** Add time to a running, paused or just-finished round. */
export function addRingTime(s: RingState, sec: number, now: number): RingState {
  if (s.status === 'running' && s.endsAt !== null) return { ...s, durationSec: s.durationSec + sec, endsAt: s.endsAt + sec * 1000 }
  if (s.status === 'paused') return { ...s, durationSec: s.durationSec + sec, leftSec: s.leftSec + sec }
  if (s.status === 'done') return { ...s, status: 'running', durationSec: sec, endsAt: now + sec * 1000, startedAt: now }
  return s
}

/** True when a running round has reached zero and should ring. */
export function ringDue(s: RingState, now: number): boolean {
  return s.status === 'running' && s.endsAt !== null && now >= s.endsAt
}

/** Fraction of the round still left, 0..1 (drives the draining ring). */
export function ringFraction(s: RingState, now: number): number {
  if (!s.durationSec) return 0
  return ringLeft(s, now) / s.durationSec
}

/** h:mm:ss for an hour or more, otherwise mm:ss. */
export function fmtRing(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** XP for finishing a round: only rounds of 5 minutes or more count. */
export const ringXp = (durationSec: number) => (durationSec >= 5 * 60 ? 5 : 0)

/**
 * How far the round has gone, 0 at the start to 1 at the end. Idle shows the start pose,
 * done shows the end pose. Drives the Ring mascots: SunSun rises, Coming melts.
 */
export function ringProgress(s: RingState, now: number): number {
  if (s.status === 'idle') return 0
  if (s.status === 'done') return 1
  return Math.max(0, Math.min(1, 1 - ringFraction(s, now)))
}

export interface MascotPose {
  /** SunSun's centre, as a fraction of the ring's inner height from the top (1.25 = hidden below). */
  sunY: number
  sunScale: number
  /** Coming's blob, scaled from its bottom edge. */
  blobScaleX: number
  blobScaleY: number
  /** The halo sinks and fades as Coming melts. */
  haloDrop: number
  haloOpacity: number
  /** Puddle width as a fraction of Coming's width. */
  puddle: number
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOut = (t: number) => 1 - (1 - t) ** 1.6

export function mascotPose(progress: number): MascotPose {
  const p = Math.max(0, Math.min(1, progress))
  const rise = easeOut(p)
  // Melting: spreads a little wider first, then shrinks to a small flat remnant.
  const sx = 1 + 0.25 * Math.sin(Math.PI * p * 0.8) - 0.75 * p * p
  const sy = lerp(1, 0.2, p ** 0.9)
  return {
    sunY: lerp(1.2, 0.68, rise),
    sunScale: lerp(0.86, 1, rise),
    blobScaleX: Math.max(0.3, sx),
    blobScaleY: sy,
    haloDrop: lerp(0, 0.42, p),
    haloOpacity: Math.max(0, 1 - p * 1.25),
    puddle: lerp(0, 0.9, Math.sqrt(p)),
  }
}
