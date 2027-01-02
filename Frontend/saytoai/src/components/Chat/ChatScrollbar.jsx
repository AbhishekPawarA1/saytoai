import { useRef } from 'react'

export default function ChatScrollbar({
  ratio,
  canScroll,
  isScrolling,
  onScrollToRatio,
}) {
  const trackRef = useRef(null)

  if (!canScroll) return null

  function scrollToTrackY(clientY) {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    onScrollToRatio(pct)
  }

  function handlePointerDown(e) {
    scrollToTrackY(e.clientY)
    const onMove = (ev) => scrollToTrackY(ev.clientY)
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div
      ref={trackRef}
      className={`snake-track ${isScrolling ? 'snake-track--active' : ''}`}
      onPointerDown={handlePointerDown}
      role="scrollbar"
      aria-label="Chat scroll"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="snake-thumb"
        style={{ top: `calc(${ratio * 100}% - ${ratio * 76}px)` }}
      >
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
