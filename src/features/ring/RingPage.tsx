import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import { PageHeader, Card } from '../../components/ui/controls'
import { ProgressRing } from '../../components/graphics/ProgressRing'
import { useRing } from './useRing'
import { RING_MAX_MIN, RING_PRESETS, fmtRing, mascotPose, ringFraction, ringLeft, ringProgress } from '../../engine/ring'
import { ComingMelt, SunSunRise } from './RingMascots'

/** Ring colour gets more urgent as time runs out: calm plum → gold → rose in the last minute. */
function ringColor(left: number, frac: number): string {
  if (left <= 60) return '#a0465a'
  if (frac <= 0.25) return '#c9a560'
  return 'var(--c-plum)'
}

export function RingPage() {
  const ring = useRing()
  const [now, setNow] = useState(() => Date.now())
  const [custom, setCustom] = useState(false)
  const [h, setH] = useState(Math.floor(ring.lastCustomMin / 60))
  const [m, setM] = useState(ring.lastCustomMin % 60)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  const left = ringLeft(ring, now)
  const frac = ringFraction(ring, now)
  const idle = ring.status === 'idle'
  const done = ring.status === 'done'
  const urgent = ring.status === 'running' && left <= 60
  const customMin = Math.min(RING_MAX_MIN, h * 60 + m)
  const pose = mascotPose(ringProgress(ring, now))
  const scene = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 360 })
  useEffect(() => {
    const el = scene.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // The ring grows with the scene so the countdown reads from across the desk.
  // Sized from the width and the window height; the scene is just tall enough for the ring and a strip of floor.
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight
  const RING = Math.round(Math.max(220, Math.min(box.w * 0.78, vh * 0.42, 400)))
  const sceneH = Math.round(RING * 1.42 + 24)
  const STROKE = Math.round(RING / 18)
  const timeSize = Math.round(RING * (left >= 3600 ? 0.17 : 0.22))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <PageHeader eyebrow="Ring" title="นับถอยหลัง" back />

      <Card className="overflow-hidden !rounded-[1.25rem] !p-0">
        <div ref={scene} className="relative flex justify-center px-4 pt-6" style={{ height: sceneH }}>
          <img src={`${import.meta.env.BASE_URL}assets/ring/desert.webp`} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full select-none object-cover object-[50%_88%]" />
          <div className={`relative h-fit rounded-full ${done || urgent ? 'anim-ring-pulse' : ''}`}>
            <ProgressRing
              value={idle ? 1 : done ? 0 : frac}
              size={RING}
              stroke={STROKE}
              track="rgba(255,255,255,0.6)"
              color={done ? '#a0465a' : ringColor(left, frac)}
              label={done ? 'ครบเวลาแล้ว' : idle ? 'ยังไม่ได้ตั้งเวลา' : `เหลือ ${fmtRing(left)}`}
            >
              <div className="absolute overflow-hidden rounded-full" style={{ inset: STROKE - 1 }}>
                <SunSunRise pose={pose} done={done} />
              </div>
              <div className="relative" style={{ marginTop: -RING * 0.3 }}>
                <p className={`big-num tabular-nums leading-none ${urgent ? 'text-[#a0465a]' : ''}`} style={{ fontSize: timeSize }} role="timer">
                  {done ? '00:00' : idle ? '--:--' : fmtRing(left)}
                </p>
                <p className="mt-2 text-sm text-soft">
                  {done ? 'ครบเวลาแล้ว!' : ring.status === 'paused' ? 'พักอยู่' : idle ? 'เลือกเวลาด้านล่าง' : `จาก ${fmtRing(ring.durationSec)}`}
                </p>
              </div>
            </ProgressRing>
          </div>
          <ComingMelt pose={pose} running={ring.status === 'running'} />
        </div>

        {!idle && (
          <div className="flex flex-wrap justify-center gap-1.5 px-3 py-3 sm:gap-2 sm:px-4 sm:py-4">
            {ring.status === 'running' && (
              <button className="btn btn-primary !px-4" onClick={ring.pause} aria-label="พัก"><Pause size={18} /> พัก</button>
            )}
            {ring.status === 'paused' && (
              <button className="btn btn-primary !px-4" onClick={ring.resume} aria-label="ไปต่อ"><Play size={18} /> ไปต่อ</button>
            )}
            {done && ring.durationSec > 0 && (
              <button className="btn btn-primary" onClick={() => ring.start(Math.round(ring.durationSec / 60))}><RotateCcw size={18} /> อีกรอบ</button>
            )}
            <button className="btn btn-soft !px-3 sm:!px-4" onClick={() => ring.add(60)}><Plus size={16} /> 1 นาที</button>
            <button className="btn btn-soft !px-3 sm:!px-4" onClick={() => ring.add(5 * 60)}><Plus size={16} /> 5 นาที</button>
            <button className="btn btn-ghost !px-3 sm:!px-4" onClick={ring.reset} aria-label="หยุดและล้างเวลา"><X size={16} /><span className="hidden min-[400px]:inline">{done ? 'ปิด' : 'หยุด'}</span></button>
          </div>
        )}
      </Card>

      <Card>
        <p className="label mb-3">{idle ? 'เริ่มนับถอยหลัง (นาที)' : 'เริ่มรอบใหม่'}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
          {RING_PRESETS.map((p) => (
            <button key={p.min} className="btn btn-soft !px-2 text-base" onClick={() => { setCustom(false); ring.start(p.min) }}>
              {p.label}
            </button>
          ))}
          <button className={`btn ${custom ? 'btn-primary' : 'btn-soft'} !px-2 text-sm`} onClick={() => setCustom((c) => !c)} aria-expanded={custom}>
            กำหนดเอง
          </button>
        </div>
        {custom && (
          <form
            className="mt-3 flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (customMin < 1) return
              ring.setCustom(customMin)
              ring.start(customMin)
              setCustom(false)
            }}
          >
            <label className="text-xs text-soft">
              ชั่วโมง
              <input className="field mt-1 !w-20" type="number" inputMode="numeric" min={0} max={12} value={h} onChange={(e) => setH(Math.max(0, Math.min(12, Number(e.target.value) || 0)))} />
            </label>
            <label className="text-xs text-soft">
              นาที
              <input className="field mt-1 !w-20" type="number" inputMode="numeric" min={0} max={59} value={m} onChange={(e) => setM(Math.max(0, Math.min(59, Number(e.target.value) || 0)))} />
            </label>
            <button className="btn btn-primary" disabled={customMin < 1}><Play size={16} /> เริ่ม {fmtRing(customMin * 60)}</button>
          </form>
        )}
        <p className="mt-3 text-[11px] text-soft">นับต่อได้แม้สลับหน้าหรือล็อกจอ เปิดแอปกลับมาเวลาก็ยังตรง ครบรอบ 5 นาทีขึ้นไปได้ +5 XP</p>
      </Card>
    </div>
  )
}
