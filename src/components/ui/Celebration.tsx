import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useUI } from '../../store/useUI'

const BITS = ['✦', '✨', '⭐', '🎉', '✦', '💫', '✦', '🌟', '✨', '🎊', '✦', '⭐']

/** A short confetti burst from the middle of the screen. Plays when useUI.celebrate() is called. */
export function Celebration() {
  const burst = useUI((s) => s.burst)
  const [show, setShow] = useState(0)
  useEffect(() => {
    if (!burst) return
    if (document.documentElement.classList.contains('reduce-motion')) return
    setShow(burst)
    const t = setTimeout(() => setShow(0), 1600)
    return () => clearTimeout(t)
  }, [burst])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center">
      <AnimatePresence>
        {show > 0 &&
          BITS.map((b, i) => {
            const angle = (i / BITS.length) * Math.PI * 2
            const dist = 120 + (i % 3) * 50
            return (
              <motion.span
                key={`${show}-${i}`}
                className="absolute text-2xl"
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
                animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 40, scale: 1.2, opacity: 0, rotate: (i % 2 ? 1 : -1) * 120 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.3, ease: 'easeOut' }}
              >
                {b}
              </motion.span>
            )
          })}
      </AnimatePresence>
    </div>
  )
}
