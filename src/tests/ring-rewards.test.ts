import { beforeEach, describe, expect, it } from 'vitest'
import { resetStore, S } from './helpers'
import { addRingTime, fmtRing, pauseRing, resumeRing, ringDue, ringFraction, ringLeft, ringXp, startRing } from '../engine/ring'
import { badges, bestDay, comboFor, isProgress, nextCombo, planDayReached, stepsOn, streak, xpOn } from '../engine/rewards/highlights'
import { answer, rewardLine } from '../orchestration/useOrchestration'
import type { AttentionItem, WriteBackEvent, WriteBackPayload } from '../orchestration/types'
import type { RewardTransaction } from '../types'

const T0 = Date.parse('2026-12-06T08:00:00.000Z')

describe('Ring countdown', () => {
  it('starts, counts down from endsAt, and is due at zero', () => {
    const r = startRing(5, T0)
    expect(r.status).toBe('running')
    expect(ringLeft(r, T0)).toBe(300)
    expect(ringLeft(r, T0 + 61_000)).toBe(239)
    expect(ringDue(r, T0 + 299_000)).toBe(false)
    expect(ringDue(r, T0 + 300_000)).toBe(true)
    expect(ringLeft(r, T0 + 999_000)).toBe(0)
  })

  it('pause freezes the time left and resume continues from there', () => {
    const p = pauseRing(startRing(10, T0), T0 + 120_000)
    expect(p.status).toBe('paused')
    expect(ringLeft(p, T0 + 999_999)).toBe(480)
    const r = resumeRing(p, T0 + 500_000)
    expect(ringLeft(r, T0 + 500_000)).toBe(480)
    expect(ringDue(r, T0 + 500_000 + 480_000)).toBe(true)
  })

  it('+time extends the round and the ring fraction', () => {
    const r = addRingTime(startRing(5, T0), 60, T0)
    expect(r.durationSec).toBe(360)
    expect(ringLeft(r, T0)).toBe(360)
    expect(ringFraction(r, T0 + 180_000)).toBeCloseTo(0.5)
  })

  it('custom length is clamped to 1 minute … 12 hours', () => {
    expect(startRing(0, T0).durationSec).toBe(60)
    expect(startRing(9999, T0).durationSec).toBe(12 * 3600)
  })

  it('formats mm:ss and h:mm:ss; only rounds of 5 min+ earn XP', () => {
    expect(fmtRing(59)).toBe('00:59')
    expect(fmtRing(15 * 60)).toBe('15:00')
    expect(fmtRing(2 * 3600)).toBe('2:00:00')
    expect(ringXp(4 * 60)).toBe(0)
    expect(ringXp(5 * 60)).toBe(5)
  })
})

const ev = (title: string, payload: WriteBackPayload, localDate = '2026-12-06', source: 'company_tasks' | 'life_os' = 'company_tasks'): WriteBackEvent => ({
  id: Math.random().toString(36),
  target: { source, externalId: title, url: null } as unknown as WriteBackEvent['target'],
  title,
  payload,
  createdAt: '2026-12-06T08:00:00.000Z',
  localDate,
  delivery: 'sent',
  sentAt: null,
})
const done: WriteBackPayload = { kind: 'action', outcome: 'done', note: '' }
const tx = (createdAt: string, sid = 'x'): RewardTransaction => ({ id: sid + createdAt, sourceEventId: sid, amount: 10, rewardType: 'xp', reason: '', createdAt })

describe('Reward highlights', () => {
  it('counts only progress answers as steps', () => {
    expect(isProgress(done)).toBe(true)
    expect(isProgress({ kind: 'action', outcome: 'deferred', note: '' })).toBe(false)
    expect(isProgress({ kind: 'life', outcome: 'skipped', note: '' })).toBe(false)
    const events = [ev('AI COS D01', done), ev('AI COS D02', done), ev('AI COS D03', { kind: 'action', outcome: 'blocked', note: '' }), ev('AI COS D00', done, '2026-12-05')]
    expect(stepsOn(events, '2026-12-06')).toBe(2)
    expect(bestDay(events)).toBe(2)
  })

  it('plan day reached comes from the highest finished Dxx', () => {
    expect(planDayReached([ev('AI COS D04 — x', done), ev('AI COS D12 — y', done), ev('AI COS D20', { kind: 'action', outcome: 'deferred', note: '' })])).toBe(12)
    expect(planDayReached([])).toBeNull()
  })

  it('combos fire exactly at 3, 5 and 8 steps', () => {
    expect(comboFor(2)).toBeNull()
    expect(comboFor(3)?.bonus).toBe(20)
    expect(comboFor(5)?.bonus).toBe(30)
    expect(nextCombo(5)?.at).toBe(8)
    expect(nextCombo(8)).toBeNull()
  })

  it('streak counts days in a row with XP, allowing today to be empty so far', () => {
    const tz = 'Asia/Bangkok'
    const txs = [tx('2026-12-04T03:00:00Z'), tx('2026-12-05T03:00:00Z')]
    expect(streak(txs, '2026-12-06', tz)).toBe(2)
    expect(streak([...txs, tx('2026-12-06T03:00:00Z')], '2026-12-06', tz)).toBe(3)
    expect(streak([tx('2026-12-01T03:00:00Z')], '2026-12-06', tz)).toBe(0)
    expect(xpOn([...txs, tx('2026-12-06T03:00:00Z')], '2026-12-06', tz)).toBe(10)
  })

  it('badges unlock from the inputs', () => {
    const b = badges({ totalSteps: 6, bestDaySteps: 5, streak: 1, planDay: 12, rings: 5, xp: 100 })
    const got = b.filter((x) => x.earned).map((x) => x.id)
    expect(got).toEqual(['first', 'combo3', 'combo5', 'd10', 'ring5'])
  })
})

describe('Combo + gift from AI COS steps (store)', () => {
  beforeEach(() => {
    resetStore('2026-12-06T03:00:00.000Z')
  })
  const item = (n: number): AttentionItem =>
    ({ key: `company_tasks:d${n}`, type: 'do', title: `AI COS D0${n}`, ref: { source: 'company_tasks', externalId: `d${n}` }, planDay: n, score: 1 }) as unknown as AttentionItem

  it('3 steps in a day pay a one-time combo bonus and unlock the Mystery Gift without a One Thing', () => {
    const r1 = answer(item(1), done)
    expect(r1).toMatchObject({ xp: 10, steps: 1, combo: null, giftUnlocked: false })
    expect(rewardLine(r1)).toContain('อีก 2 ขั้น')
    answer(item(2), done)
    const r3 = answer(item(3), done)
    expect(r3.steps).toBe(3)
    expect(r3.combo?.label).toBe('Combo x3')
    expect(r3.xp).toBe(30)
    expect(r3.giftUnlocked).toBe(true)
    expect(S().gifts[S().today()]?.unlocked).toBe(true)
    // deferring is not progress: no XP, no step
    const d = answer(item(4), { kind: 'action', outcome: 'deferred', note: '' })
    expect(d).toMatchObject({ xp: 0, steps: 0 })
    // the combo bonus is never paid twice
    expect(S().transactions.filter((t) => t.sourceEventId.startsWith('combo:') && t.rewardType === 'xp')).toHaveLength(1)
  })
})

describe('Home Today ring', () => {
  it('counts AI COS steps, and leaves an unpicked One Thing out', async () => {
    const { todayProgress } = await import('../engine/rewards/highlights')
    // no routines, no One Thing, 3 plan steps → full ring
    expect(todayProgress({ blocksDone: 0, blocksTotal: 0, oneThing: 'none', steps: 3 })).toBe(1)
    // nothing done yet
    expect(todayProgress({ blocksDone: 0, blocksTotal: 4, oneThing: 'none', steps: 0 })).toBe(0)
    // 2 of 4 routines + 3 steps, no One Thing: 5/7
    expect(todayProgress({ blocksDone: 2, blocksTotal: 4, oneThing: 'none', steps: 3 })).toBeCloseTo(5 / 7)
    // picked but open One Thing still weighs 3
    expect(todayProgress({ blocksDone: 0, blocksTotal: 0, oneThing: 'open', steps: 3 })).toBeCloseTo(3 / 6)
    // more steps than the goal never pass 100%
    expect(todayProgress({ blocksDone: 1, blocksTotal: 1, oneThing: 'done', steps: 8 })).toBe(1)
  })
})
