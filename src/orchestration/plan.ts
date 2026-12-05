import type { AttentionItem } from './types'

/**
 * AI COS plan order. Company Tasks follow a day-by-day plan ("AI COS D03 — …").
 * Eve works through it in order without skipping a day, so BECOMING orders
 * business work by plan day, not by work mode or owner.
 *
 * The day comes from the task's `planDay` when the source supplies it, and
 * otherwise from a "Dxx" token in the title.
 */
export function planDayFromTitle(title: string): number | null {
  const m = title.match(/\bD(\d{1,3})\b/)
  return m ? Number(m[1]) : null
}

export const isBusiness = (i: AttentionItem): i is Extract<AttentionItem, { type: 'do' | 'review' | 'decide' }> =>
  i.type === 'do' || i.type === 'review' || i.type === 'decide'

/** Business items in plan order: plan days ascending, then items without a day by score. Stable. */
export function inPlanOrder<T extends AttentionItem>(items: T[]): T[] {
  return items
    .map((it, idx) => ({ it, idx }))
    .sort((a, b) => {
      const da = a.it.planDay ?? null
      const db = b.it.planDay ?? null
      if (da !== null && db !== null) return da - db || a.idx - b.idx
      if (da !== null) return -1
      if (db !== null) return 1
      return b.it.score - a.it.score || a.idx - b.idx
    })
    .map((x) => x.it)
}

/**
 * Re-slot plan items inside an already score-sorted list so that among
 * themselves they run in day order. Other items keep their places.
 */
export function enforcePlanOrder<T extends AttentionItem>(items: T[]): T[] {
  const slots: number[] = []
  const planned: T[] = []
  items.forEach((it, i) => {
    if (it.planDay != null) {
      slots.push(i)
      planned.push(it)
    }
  })
  const ordered = inPlanOrder(planned)
  const out = items.slice()
  slots.forEach((s, k) => (out[s] = ordered[k]))
  return out
}

/** The earliest open plan day, or null when no business item carries one. */
export function nextPlanDay(items: AttentionItem[]): number | null {
  let min: number | null = null
  for (const i of items) if (i.planDay != null && (min === null || i.planDay < min)) min = i.planDay
  return min
}

export const dayLabel = (d: number) => `D${String(d).padStart(2, '0')}`
