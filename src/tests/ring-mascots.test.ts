import { describe, expect, it } from 'vitest'
import { idleRing, mascotPose, pauseRing, ringProgress, startRing } from '../engine/ring'

const T0 = Date.parse('2026-12-06T08:00:00.000Z')

describe('Ring mascots', () => {
  it('ties progress to the time left: idle 0, half way 0.5, done 1, frozen when paused', () => {
    const r = startRing(10, T0)
    expect(ringProgress(idleRing(), T0)).toBe(0)
    expect(ringProgress(r, T0)).toBe(0)
    expect(ringProgress(r, T0 + 300_000)).toBeCloseTo(0.5)
    const p = pauseRing(r, T0 + 150_000)
    expect(ringProgress(p, T0 + 999_000)).toBeCloseTo(0.25)
    expect(ringProgress({ ...r, status: 'done' }, T0)).toBe(1)
  })

  it('SunSun starts hidden low in the circle and rises; Coming melts to a small flat remnant with a puddle', () => {
    const start = mascotPose(0)
    const mid = mascotPose(0.5)
    const end = mascotPose(1)
    expect(start.sunY).toBeGreaterThan(1)
    expect(mid.sunY).toBeLessThan(start.sunY)
    expect(end.sunY).toBeLessThan(mid.sunY)
    expect(start.blobScaleY).toBe(1)
    expect(end.blobScaleY).toBeLessThan(0.3)
    expect(end.blobScaleX).toBeLessThan(0.6)
    expect(end.blobScaleY).toBeLessThan(end.blobScaleX)
    expect(start.puddle).toBe(0)
    expect(end.puddle).toBeGreaterThan(mid.puddle)
    expect(end.haloOpacity).toBe(0)
  })
})
