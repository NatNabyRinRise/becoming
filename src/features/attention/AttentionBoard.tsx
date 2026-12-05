import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Link2 } from 'lucide-react'
import { Avatar } from '../../components/companions/Avatar'
import { reloadSources, useAttention, useSources } from '../../orchestration/useOrchestration'
import { setSourcePreference } from '../../orchestration/sources'
import type { AttentionItem } from '../../orchestration/types'
import { dayLabel, inPlanOrder, isBusiness } from '../../orchestration/plan'
import { AttentionRow, TYPE_META, TypeBadge } from './AttentionUI'

/** Plan first (AI COS day order), then thinking and life, owners last. */
type Tab = 'plan' | 'think' | 'life' | 'owner'
const TABS: { id: Tab; emoji: string; label: string; th: string }[] = [
  { id: 'plan', emoji: '📅', label: 'ตามแผน', th: 'งานตามลำดับวันของแผน AI COS · ทำทีละวัน ไม่ข้ามวัน' },
  { id: 'think', emoji: TYPE_META.think.emoji, label: TYPE_META.think.label, th: TYPE_META.think.th },
  { id: 'life', emoji: TYPE_META.life.emoji, label: TYPE_META.life.label, th: TYPE_META.life.th },
  { id: 'owner', emoji: '👤', label: 'ผู้รับผิดชอบ', th: 'งานเดียวกัน จัดตามผู้รับผิดชอบ (เรียงตามวันในแต่ละคน)' },
]
const LEVEL_TH = { recovery: 'ควรพัก', light: 'เบา ๆ', steady: 'พอดี', strong: 'เต็มที่' } as const

/** Home: what deserves Eve's attention now, by attention type. */
export function AttentionBoard() {
  const { queue, error } = useAttention()
  const status = useSources((x) => x.status)
  const [tab, setTab] = useState<Tab | null>(null)
  if (error) return <p className="glass mt-3 rounded-[1.75rem] p-4 text-sm text-soft">อ่านข้อมูลจาก AI Company ไม่สำเร็จ: {error}</p>
  if (status?.adapter === 'none') {
    return (
      <section className="glass mt-3 space-y-2 rounded-[1.75rem] p-4 text-sm" aria-label="สิ่งที่ควรได้รับความสนใจ">
        <p className="label">Attention · สิ่งที่ควรดูตอนนี้</p>
        <p>ยังอ่านงานจาก Notion ไม่ได้{status.fallback ? ` — ${status.fallback.message}` : ''}</p>
        {status.fallback?.reason === 'not_signed_in' && <p className="text-xs text-soft">ไปที่ Me → Account & Sync เพื่อเข้าสู่ระบบด้วยบัญชีเดียวกับเครื่องอื่น</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          <button className="btn btn-soft !min-h-0 !px-3 !py-1.5 text-xs" onClick={() => void reloadSources()}>ลองใหม่</button>
          <Link to="/link" className="btn btn-ghost !min-h-0 !px-3 !py-1.5 text-xs underline"><Link2 size={12} /> สถานะการเชื่อม</Link>
          <button className="btn btn-ghost !min-h-0 !px-3 !py-1.5 text-xs text-soft underline" onClick={() => { setSourcePreference('mock'); void reloadSources() }}>ดูข้อมูลตัวอย่าง</button>
        </div>
      </section>
    )
  }
  if (!queue) return null
  const c = queue.capacity
  const plan = inPlanOrder(queue.items.filter(isBusiness))
  const counts: Record<Tab, number> = { plan: plan.length, think: queue.byType.think.length, life: queue.byType.life.length, owner: plan.length }
  const active: Tab = tab ?? (c.level === 'recovery' ? 'life' : plan.length > 0 ? 'plan' : queue.byType.life.length > 0 ? 'life' : 'think')
  const meta = TABS.find((t) => t.id === active)!

  return (
    <section className="glass mt-3 rounded-[1.75rem] p-4" aria-label="สิ่งที่ควรได้รับความสนใจ">
      <div className="flex items-center justify-between gap-2">
        <p className="label">Attention · สิ่งที่ควรดูตอนนี้</p>
        <Link to="/link" className="flex items-center gap-1 text-[11px] text-soft underline"><Link2 size={12} /> {status?.adapter === 'mock' ? 'ข้อมูลตัวอย่าง' : 'AI Company'}</Link>
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-2xl bg-white/40 px-3 py-2 text-xs">
        <Avatar id="bloom" size={26} />
        <span>Capacity <b>{c.score}</b> · {LEVEL_TH[c.level]} · โฟกัสได้ ~{c.focusMinutes} นาที · ไม่เกิน {c.workloadLimit} เรื่อง</span>
      </div>
      {status?.adapter === 'mock' && (
        <p className="mt-2 rounded-2xl bg-white/40 px-3 py-2 text-xs">
          นี่คือข้อมูลตัวอย่าง ไม่ใช่งานจริงจาก Notion ·{' '}
          <button className="underline" onClick={() => { setSourcePreference('auto'); void reloadSources() }}>ใช้ข้อมูลจาก Notion</button>
        </p>
      )}
      {c.warning && <p className="mt-2 text-xs text-soft">⚠️ {c.warning}</p>}

      <div role="tablist" aria-label="มุมมอง" className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} aria-pressed={active === t.id} className="chip shrink-0 !px-3 !py-1.5 text-xs" onClick={() => setTab(t.id)}>
            <span aria-hidden>{t.emoji}</span> {t.label}
            {t.id !== 'owner' && <span className="ml-1 opacity-70">{counts[t.id]}</span>}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-soft">{meta.th}</p>

      {active === 'plan' && <PlanList items={plan} show={Math.min(4, Math.max(3, c.workloadLimit))} />}
      {active === 'owner' && <OwnerList items={plan} />}
      {(active === 'think' || active === 'life') &&
        (queue.byType[active].length === 0 ? (
          <p className="py-3 text-sm text-soft">ไม่มีอะไรรออยู่ในหมวดนี้</p>
        ) : (
          <ul className="mt-1">
            {queue.byType[active].slice(0, 4).map((i) => (
              <li key={i.key}><AttentionRow item={i} /></li>
            ))}
          </ul>
        ))}
      {queue.held > 0 && <p className="mt-1 text-[11px] text-soft">เลื่อนไว้ก่อน {queue.held} เรื่อง (กลับมาพรุ่งนี้)</p>}
    </section>
  )
}

function DayBadge({ day }: { day: number | null | undefined }) {
  if (day == null) return null
  return <span className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-semibold tracking-wider">{dayLabel(day)}</span>
}

const Lead = ({ item }: { item: AttentionItem }) => (
  <>
    <DayBadge day={item.planDay} />
    <TypeBadge type={item.type} />
  </>
)

/** The next few items of the plan, in day order. The rest wait their turn. */
function PlanList({ items, show }: { items: AttentionItem[]; show: number }) {
  if (items.length === 0) return <p className="py-3 text-sm text-soft">ไม่มีงานในแผนที่รอเธออยู่</p>
  const now = items.slice(0, show)
  const rest = items.slice(show)
  const restDays = rest.map((i) => i.planDay).filter((d): d is number => d != null)
  return (
    <>
      <ul className="mt-1">
        {now.map((i, n) => (
          <li key={i.key}>
            {n === 0 && <p className="px-2 pt-1 text-[11px] font-semibold text-soft">ถัดไปในแผน</p>}
            <AttentionRow item={i} lead={<Lead item={i} />} />
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <p className="mt-1 text-[11px] text-soft">
          ต่อจากนี้อีก {rest.length} รายการ{restDays.length > 0 ? ` (${dayLabel(restDays[0])}${restDays.length > 1 ? `–${dayLabel(restDays[restDays.length - 1])}` : ''})` : ''} จะขึ้นมาเมื่อทำรายการก่อนหน้าเสร็จ
        </p>
      )}
    </>
  )
}

/** Same plan items, grouped by who in the AI Company owns them. */
function OwnerList({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) return <p className="py-3 text-sm text-soft">ไม่มีงานที่รอเธออยู่</p>
  const groups = new Map<string, AttentionItem[]>()
  for (const i of items) {
    const who = isBusiness(i) ? i.task.requestedBy || 'AI Company' : 'AI Company'
    groups.set(who, [...(groups.get(who) ?? []), i])
  }
  return (
    <div className="mt-1 space-y-2">
      {[...groups].map(([who, list]) => (
        <div key={who}>
          <p className="px-2 pt-1 text-[11px] font-semibold text-soft">{who} · {list.length}</p>
          <ul>
            {list.slice(0, 4).map((i) => (
              <li key={i.key}><AttentionRow item={i} lead={<Lead item={i} />} /></li>
            ))}
          </ul>
          {list.length > 4 && <p className="px-2 text-[11px] text-soft">และอีก {list.length - 4} รายการ</p>}
        </div>
      ))}
    </div>
  )
}
