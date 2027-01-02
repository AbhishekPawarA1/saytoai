import { useRef, useEffect } from 'react'

export default function ChatScrollbar({
  canScroll,
  isScrolling,
  trackRef,
  onScrollToRatio,
}) {
  const draggingRef = useRef(false)

  useEffect(() => {
    const onMove = (ev) => {
      if (!draggingRef.current || !trackRef.current) return
      const rect = trackRef.current.getBoundingClientRect()
      const pct = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height))
      onScrollToRatio(pct)
    }
    const onUp = () => {
      draggingRef.current = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [trackRef, onScrollToRatio])

  if (!canScroll) return null

  function handlePointerDown(e) {
    if (!trackRef.current) return
    draggingRef.current = true
    const rect = trackRef.current.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    onScrollToRatio(pct)
  }

  return (
    <div
      ref={trackRef}
      className={`snake-track ${isScrolling ? 'snake-track--active' : ''}`}
      onPointerDown={handlePointerDown}
      role="scrollbar"
      aria-label="Chat scroll"
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="snake-thumb">
        <svg
          className="snake-svg"
          viewBox="0 0 24 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="snakeGrad" x1="12" y1="4" x2="12" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
          </defs>
          <rect
            x="9.5"
            y="6"
            width="5"
            height="64"
            rx="2.5"
            fill="url(#snakeGrad)"
          />
        </svg>
      </div>
    </div>
  )
}
