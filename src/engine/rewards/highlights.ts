import type { RewardTransaction } from '../../types'
import type { WriteBackEvent, WriteBackPayload } from '../../orchestration/types'
import { planDayFromTitle } from '../../orchestration/plan'
import { addDays, localDate } from '../../utils/date'

/**
 * Reward highlights: the playful layer on top of XP.
 * Everything here is derived from data the app already keeps (XP transactions
 * and the AI Company answers), so nothing new is stored or synced.
 */

/** An answer that moves work forward (done, reviewed, decided). Deferred / blocked / skipped do not count. */
export function isProgress(p: WriteBackPayload): boolean {
  if (p.kind === 'action') return p.outcome === 'done'
  if (p.kind === 'life') return p.outcome === 'done'
  return p.kind === 'review' || p.kind === 'decision' || p.kind === 'idea'
}

/** Steps Eve moved forward on a given day (AI COS steps, reviews, decisions, life items). */
export function stepsOn(events: WriteBackEvent[], date: string): number {
  return events.filter((e) => e.localDate === date && isProgress(e.payload)).length
}

/** Combo tiers: reaching N steps in one day pays a one-time bonus that day. */
export const COMBOS = [
  { at: 3, bonus: 20, label: 'Combo x3' },
  { at: 5, bonus: 30, label: 'Combo x5' },
  { at: 8, bonus: 50, label: 'Combo x8' },
] as const

/** Steps that unlock the daily Mystery Gift without a One Thing. */
export const GIFT_STEPS = 3

export function comboFor(steps: number) {
  return COMBOS.find((c) => c.at === steps) ?? null
}

export function nextCombo(steps: number) {
  return COMBOS.find((c) => c.at > steps) ?? null
}

/** XP earned on a local day. */
export function xpOn(txs: RewardTransaction[], date: string, tz: string): number {
  return txs.filter((t) => t.rewardType === 'xp' && localDate(new Date(t.createdAt), tz) === date).reduce((a, t) => a + t.amount, 0)
}

/** Days in a row (ending today, or yesterday if today has nothing yet) with any XP. */
export function streak(txs: RewardTransaction[], today: string, tz: string): number {
  const days = new Set(txs.filter((t) => t.rewardType === 'xp').map((t) => localDate(new Date(t.createdAt), tz)))
  let d = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

/** Highest AI COS plan day Eve has finished (from "Dxx" in the answered task's title). */
export function planDayReached(events: WriteBackEvent[]): number | null {
  let max: number | null = null
  for (const e of events) {
    if (e.target?.source !== 'company_tasks' || !isProgress(e.payload)) continue
    const d = planDayFromTitle(e.title)
    if (d !== null && (max === null || d > max)) max = d
  }
  return max
}

/** Finished Ring countdowns. */
export function ringsDone(txs: RewardTransaction[]): number {
  return txs.filter((t) => t.rewardType === 'xp' && t.sourceEventId.startsWith('ring:')).length
}

export interface Badge {
  id: string
  icon: string
  title: string
  hint: string
  earned: boolean
}

export interface BadgeInput {
  totalSteps: number
  bestDaySteps: number
  streak: number
  planDay: number | null
  rings: number
  xp: number
}

export function badges(i: BadgeInput): Badge[] {
  const pd = i.planDay ?? 0
  return [
    { id: 'first', icon: '🌱', title: 'ก้าวแรก', hint: 'ทำงานในแผนเสร็จ 1 ขั้น', earned: i.totalSteps >= 1 },
    { id: 'combo3', icon: '⚡', title: 'Combo x3', hint: '3 ขั้นในวันเดียว', earned: i.bestDaySteps >= 3 },
    { id: 'combo5', icon: '🔥', title: 'On Fire', hint: '5 ขั้นในวันเดียว', earned: i.bestDaySteps >= 5 },
    { id: 'combo8', icon: '🚀', title: 'Unstoppable', hint: '8 ขั้นในวันเดียว', earned: i.bestDaySteps >= 8 },
    { id: 'streak3', icon: '📅', title: 'ต่อเนื่อง 3 วัน', hint: 'มี XP 3 วันติด', earned: i.streak >= 3 },
    { id: 'streak7', icon: '🏆', title: 'ครบสัปดาห์', hint: 'มี XP 7 วันติด', earned: i.streak >= 7 },
    { id: 'd10', icon: '🧭', title: 'ถึง D10', hint: 'แผน AI COS ถึงวันที่ 10', earned: pd >= 10 },
    { id: 'd20', icon: '🗺️', title: 'ถึง D20', hint: 'แผน AI COS ถึงวันที่ 20', earned: pd >= 20 },
    { id: 'd29', icon: '👑', title: 'จบแผน', hint: 'แผน AI COS ถึง D29', earned: pd >= 29 },
    { id: 'ring5', icon: '⏰', title: 'Ring Master', hint: 'นับถอยหลัง Ring ครบ 5 รอบ', earned: i.rings >= 5 },
    { id: 'xp500', icon: '✨', title: '500 XP', hint: 'สะสมครบ 500 XP', earned: i.xp >= 500 },
  ]
}

/** Most steps done in any single day. */
export function bestDay(events: WriteBackEvent[]): number {
  const per = new Map<string, number>()
  for (const e of events) if (isProgress(e.payload)) per.set(e.localDate, (per.get(e.localDate) ?? 0) + 1)
  return Math.max(0, ...per.values())
}

export interface TodayProgressInput {
  blocksDone: number
  blocksTotal: number
  /** 'none' = no One Thing picked today: it is left out instead of holding the ring down. */
  oneThing: 'none' | 'open' | 'done'
  /** AI COS / plan steps moved forward today. */
  steps: number
}

/**
 * Home "Today" ring, 0..1. Three parts:
 * My Day routines (1 each), the One Thing (weight 3, only if picked),
 * and plan steps (1 each, out of a daily goal of GIFT_STEPS; more steps raise the goal).
 */
export function todayProgress(i: TodayProgressInput): number {
  const stepGoal = Math.max(GIFT_STEPS, i.steps)
  const oneW = i.oneThing === 'none' ? 0 : 3
  const total = i.blocksTotal + oneW + stepGoal
  const done = i.blocksDone + (i.oneThing === 'done' ? oneW : 0) + i.steps
  return total > 0 ? Math.min(1, done / total) : 0
}
