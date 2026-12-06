import type { MascotPose } from '../../engine/ring'

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/ring/${name}`
/** Smooth the 250 ms ticks; long enough to glide, short enough to stop promptly on pause. */
const glide = 'transform 900ms linear, opacity 900ms linear, width 900ms linear'

/** SunSun rising from behind the sand inside the ring. Render inside a round, overflow-hidden box. */
export function SunSunRise({ pose, done }: { pose: MascotPose; done: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 70%, rgba(255,240,196,.85), rgba(244,226,246,.55) 55%, rgba(236,222,248,.35))' }} />
      <div
        className="absolute left-1/2 w-[54%]"
        style={{
          top: `${pose.sunY * 100}%`,
          transform: `translate(-50%, -50%) scale(${pose.sunScale})`,
          transition: 'top 900ms linear, transform 900ms linear',
        }}
      >
        <img
          src={asset('sunsun.webp')}
          alt=""
          draggable={false}
          className={`block w-full select-none ${done ? 'anim-float' : ''}`}
          style={{ filter: 'drop-shadow(0 0 14px rgba(255,214,102,.55))' }}
        />
      </div>
      {/* sand in front of the sun, so it rises from behind the dune */}
      <svg className="absolute inset-x-0 bottom-0 h-[24%] w-full" viewBox="0 0 100 34" preserveAspectRatio="none">
        <path d="M0 14C18 6 34 10 50 12s34-6 50 0v22H0z" fill="#f3d8cf" />
        <path d="M0 20c20-6 40-2 58 1s30 0 42-3v16H0z" fill="#f7e1d6" />
      </svg>
    </div>
  )
}

/** Coming melting on the desert floor: the blob flattens and shrinks, a puddle spreads beside it. */
export function ComingMelt({ pose, running }: { pose: MascotPose; running: boolean }) {
  const melting = pose.blobScaleY < 0.999
  return (
    <div className="pointer-events-none absolute bottom-[5%] left-[3%] w-[34%] max-w-[150px]" aria-hidden="true">
      {/* puddle spreading to the right of the blob */}
      <svg
        className="absolute bottom-[-4%] left-[40%] h-[20%] overflow-visible"
        style={{ width: `${pose.puddle * 100}%`, transition: glide }}
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
      >
        <defs>
          <radialGradient id="cm-puddle" cx="0.45" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#f7ecff" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#d6bdf3" stopOpacity="0.85" />
            <stop offset="1" stopColor="#c3a6ea" stopOpacity="0.7" />
          </radialGradient>
        </defs>
        <path d="M4 11C4 4 22 2 40 3s30-1 44 2 14 10 4 13-30 2-46 1S4 17 4 11z" fill="url(#cm-puddle)" opacity={pose.puddle > 0 ? 1 : 0} />
        <ellipse cx="30" cy="7" rx="12" ry="2" fill="#fff" opacity={pose.puddle > 0.1 ? 0.7 : 0} />
      </svg>
      {/* a droplet left on the floor once the melt is well along */}
      <span
        className="absolute bottom-[-2%] block h-[9%] w-[7%] rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-b from-[#f3e8ff] to-[#c9adef] shadow-[inset_-1px_-2px_3px_rgba(150,110,210,.35)]"
        style={{ left: `${44 + pose.puddle * 90}%`, opacity: pose.puddle > 0.6 ? 1 : 0, transition: glide.replace('transform', 'left 900ms linear, transform') }}
      />
      <div className="relative" style={{ transform: `scale(${pose.blobScaleX}, ${pose.blobScaleY})`, transformOrigin: '50% 100%', transition: glide }}>
        <img
          src={asset('coming-halo.webp')}
          alt=""
          draggable={false}
          className="relative block w-full select-none"
          style={{
            // undo the blob's squash so the halo keeps its shape while it sinks and fades
            transform: `translateY(${pose.haloDrop * 100}%) scale(${1 / pose.blobScaleX}, ${1 / pose.blobScaleY})`,
            transformOrigin: '50% 100%',
            opacity: pose.haloOpacity,
            transition: glide,
          }}
        />
        <img src={asset('coming-body.webp')} alt="" draggable={false} className={`relative block w-full select-none ${running && melting ? 'anim-wobble' : ''}`} />
      </div>
    </div>
  )
}

