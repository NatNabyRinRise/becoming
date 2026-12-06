import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AlarmClock } from 'lucide-react'
import { useRing, chime } from './useRing'
import { fmtRing, ringDue, ringLeft, ringXp } from '../../engine/ring'
import { useStore } from '../../store/useStore'
import { useUI } from '../../store/useUI'

/**
 * Lives in the app shell: rings when a countdown reaches zero on any screen,
 * and shows a small pill with the time left when you are not on the Ring page.
 */
export function RingWatcher() {
  const ring = useRing()
  const loc = useLocation()
  const [now, setNow] = useState(() => Date.now())
  const active = ring.status === 'running'

  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    const onVis = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [active])

  useEffect(() => {
    if (!ringDue(ring, now)) return
    const r = useRing.getState()
    const durationSec = r.durationSec
    const id = r.startedAt
    r.finish()
    chime()
    const xp = ringXp(durationSec)
    const got = xp > 0 && id !== null && useStore.getState().awardEvent(`ring:${id}`, xp, `Ring ${Math.round(durationSec / 60)} นาที`)
    useUI.getState().showToast(got ? `⏰ ครบเวลาแล้ว! +${xp} XP` : '⏰ ครบเวลาแล้ว!', got ? 'xp' : 'info')
    useUI.getState().celebrate()
    try {
      if (document.visibilityState !== 'visible' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification('Ring ⏰', { body: 'ครบเวลาแล้ว', icon: './icon-192.png', tag: 'ring' })
      }
    } catch {
      /* some mobile browsers only allow notifications from a service worker */
    }
  }, [ring, now])

  const onRing = loc.pathname === '/ring' || loc.pathname === '/focus'
  if (onRing || ring.status === 'idle') return null
  const left = ringLeft(ring, now)
  const done = ring.status === 'done'
  return (
    <Link
      to="/ring"
      className={`glass-strong fixed bottom-[calc(env(safe-area-inset-bottom)+6rem)] left-4 z-30 flex h-12 items-center gap-2 rounded-full px-4 text-sm lg:bottom-6 ${done ? 'anim-ring-pulse' : ''}`}
      aria-label={done ? 'Ring ครบเวลาแล้ว' : `Ring เหลือ ${fmtRing(left)}`}
    >
      <AlarmClock size={18} />
      <span className="big-num tabular-nums">{done ? 'ครบแล้ว!' : fmtRing(left)}</span>
      {ring.status === 'paused' && <span className="text-xs text-soft">พัก</span>}
    </Link>
  )
}
