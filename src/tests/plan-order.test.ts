import { describe, expect, it } from 'vitest'
import { mockContext } from '../orchestration/sources/mock'
import { buildQueue, morningBriefing, pickForWindow } from '../orchestration/roles/j'
import { inPlanOrder, isBusiness, planDayFromTitle } from '../orchestration/plan'
import { emptyOrchestration, type BusinessContext, type PersonalContext } from '../orchestration/types'

const TODAY = '2026-11-25'
const personal: PersonalContext = {
  date: TODAY, nowMin: 540, energy: 70, availableMinutes: 600, circumstance: 'normal', familyCommitments: [],
  essentialMinutesLeft: 0, recoveryThreshold: 30, lowEffortThreshold: 50,
}

/** Mock company tasks renamed into an AI COS plan, shuffled so score order ≠ day order. */
function planCtx(): BusinessContext {
  const c = mockContext(TODAY, new Date('2026-11-25T02:00:00Z'))
  const days = [7, 3, 9, 4, 6, 5, 8, 10, 11, 12]
  c.companyTasks = c.companyTasks.map((t, i) => ({ ...t, title: `AI COS D${String(days[i % days.length]).padStart(2, '0')} — ${t.title}` }))
  return c
}

describe('AI COS plan order', () => {
  it('reads the plan day from the title', () => {
    expect(planDayFromTitle('AI COS D03 — Agent JD — BD, Research')).toBe(3)
    expect(planDayFromTitle('AI COS D27')).toBe(27)
    expect(planDayFromTitle('ทำโมเดล 3D')).toBeNull()
    expect(planDayFromTitle('Brand Direction')).toBeNull()
  })

  it('orders business work by day, whatever its mode or score', () => {
    const q = buildQueue({ ctx: planCtx(), personal, state: emptyOrchestration() })
    const days = inPlanOrder(q.items.filter(isBusiness)).map((i) => i.planDay)
    expect(days[0]).toBe(3)
    expect(days).toEqual([...days].sort((a, b) => a! - b!))
    // the queue itself keeps plan items in day order too
    const inQueue = q.items.filter((i) => i.planDay != null).map((i) => i.planDay!)
    expect(inQueue).toEqual([...inQueue].sort((a, b) => a - b))
  })

  it('free-time pick never jumps past the earliest open day', () => {
    const q = buildQueue({ ctx: planCtx(), personal, state: emptyOrchestration() })
    const pick = pickForWindow(q, 600)
    const chosen = pick.item ?? pick.microStep?.basedOn
    expect(chosen?.planDay).toBe(3)
  })

  it('briefing picks start from the earliest day', () => {
    const q = buildQueue({ ctx: planCtx(), personal, state: emptyOrchestration() })
    expect(morningBriefing(q).picks[0]?.planDay).toBe(3)
  })
})
