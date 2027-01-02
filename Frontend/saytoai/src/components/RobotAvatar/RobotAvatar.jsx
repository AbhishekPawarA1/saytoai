import { memo, useEffect, useRef } from 'react'
import './RobotAvatar.css'

/**
 * Fully Animated AI Robot Character:
 * - Expressive 2-layer parallax LED eyes & 3D head tilt that follow the cursor
 * - Anti-gravity hover float + digital blinking + pulsing chest AI core
 * - Thinking/loading mode: scanning visor + spinning core + rapid antenna signal
 * - Voice listening mode: lit ear sensors, sonar rings, digital waveform mouth & equalizer
 */
const RobotAvatar = memo(function RobotAvatar({
  mode = 'idle',
  compact = false,
  voice = false,
}) {
  const stageRef = useRef(null)
  const isListening = mode === 'listening'
  const isThinking = mode === 'charging' || mode === 'speaking'

  useEffect(() => {
    const el = stageRef.current
    if (!el) return

    let rafId = 0
    const handleMove = (e) => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = 0
        const rect = el.getBoundingClientRect()
        const cx = rect.left + rect.width / 2
        const cy = rect.top + rect.height / 2
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.2)))
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.2)))

        el.style.setProperty('--look-x', `${(dx * 8.5).toFixed(2)}px`)
        el.style.setProperty('--look-y', `${(dy * 5.5).toFixed(2)}px`)
        el.style.setProperty('--pupil-x', `${(dx * 3.5).toFixed(2)}px`)
        el.style.setProperty('--pupil-y', `${(dy * 2.5).toFixed(2)}px`)
        el.style.setProperty('--tilt-y', `${(dx * 10).toFixed(2)}deg`)
        el.style.setProperty('--tilt-x', `${(-dy * 7).toFixed(2)}deg`)
      })
    }

    const handleLeave = () => {
      el.style.setProperty('--look-x', '0px')
      el.style.setProperty('--look-y', '0px')
      el.style.setProperty('--pupil-x', '0px')
      el.style.setProperty('--pupil-y', '0px')
      el.style.setProperty('--tilt-y', '0deg')
      el.style.setProperty('--tilt-x', '0deg')
    }

    window.addEventListener('pointermove', handleMove, { passive: true })
    window.addEventListener('pointerleave', handleLeave)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerleave', handleLeave)
    }
  }, [])

  return (
    <div
      ref={stageRef}
      className={`anime-stage ${compact ? 'anime-stage--compact' : ''} ${voice ? 'anime-stage--voice' : ''} anime-stage--${mode}`}
      aria-label={`AI Robot is ${mode}`}
    >
      {isListening && (
        <div className="listen-rings" aria-hidden="true">
          <span className="listen-ring listen-ring--1" />
          <span className="listen-ring listen-ring--2" />
          <span className="listen-ring listen-ring--3" />
        </div>
      )}

      <div className="anime-glow" aria-hidden="true" />

      <svg
        className="anime-svg"
        viewBox="0 0 260 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Animated AI Robot"
      >
        <defs>
          <linearGradient id="botShell" x1="60" y1="36" x2="200" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="55%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="botDark" x1="60" y1="60" x2="200" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id="visorScreen" x1="130" y1="76" x2="130" y2="162" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id="botNeon" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
          <radialGradient id="eyeIris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a5f3fc" />
            <stop offset="65%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <clipPath id="visorClip">
            <rect x="76" y="74" width="108" height="80" rx="24" />
          </clipPath>
        </defs>

        <g className="bot-antenna">
          <rect x="127" y="28" width="6" height="24" rx="3" fill="#64748b" />
          <circle
            className={isThinking || isListening ? 'bot-beacon bot-beacon--fast' : 'bot-beacon'}
            cx="130"
            cy="24"
            r="7"
            fill="#22d3ee"
          />
          <circle cx="130" cy="24" r="12" stroke="#22d3ee" strokeWidth="1.5" opacity="0.4" />
        </g>

        <path
          d="M66 254 C70 206, 92 188, 130 188 C168 188, 190 206, 194 254 Z"
          fill="url(#botShell)"
          stroke="#334155"
          strokeWidth="2.5"
        />
        <path
          d="M86 254 C90 220, 104 204, 130 204 C156 204, 170 220, 174 254 Z"
          fill="url(#botDark)"
        />

        <circle className="bot-core-ring" cx="130" cy="230" r="15" stroke="url(#botNeon)" strokeWidth="2.2" strokeDasharray="6 4" />
        <circle className="bot-core" cx="130" cy="230" r="11" fill="url(#coreGlow)" />
        <circle cx="130" cy="230" r="4.5" fill="#ffffff" />

        <rect x="114" y="168" width="32" height="24" rx="6" fill="#334155" stroke="#1e293b" strokeWidth="2" />
        <line x1="116" y1="176" x2="144" y2="176" stroke="#64748b" strokeWidth="2" />
        <line x1="116" y1="183" x2="144" y2="183" stroke="#64748b" strokeWidth="2" />

        <rect x="46" y="100" width="18" height="44" rx="9" fill="url(#botDark)" stroke="url(#botNeon)" strokeWidth="2" />
        <rect
          x="51"
          y="112"
          width="6"
          height="20"
          rx="3"
          fill={isListening ? '#22d3ee' : '#6366f1'}
          className={isListening ? 'bot-sensor--active' : ''}
        />
        <rect x="196" y="100" width="18" height="44" rx="9" fill="url(#botDark)" stroke="url(#botNeon)" strokeWidth="2" />
        <rect
          x="203"
          y="112"
          width="6"
          height="20"
          rx="3"
          fill={isListening ? '#22d3ee' : '#6366f1'}
          className={isListening ? 'bot-sensor--active' : ''}
        />

        <rect
          x="62"
          y="50"
          width="136"
          height="122"
          rx="42"
          fill="url(#botShell)"
          stroke="#334155"
          strokeWidth="2.5"
        />
        <path d="M96 58 Q130 52 164 58" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />

        <rect
          x="74"
          y="72"
          width="112"
          height="84"
          rx="26"
          fill="url(#visorScreen)"
          stroke="url(#botNeon)"
          strokeWidth="2.2"
        />

        <g clipPath="url(#visorClip)">
          <g className="anime-eyes">
            <g className="bot-eye-track">
              <rect
                x="92"
                y="95"
                width="22"
                height="26"
                rx="11"
                fill="url(#eyeIris)"
                className={`bot-eye-glow ${isThinking ? 'bot-eye-glow--thinking' : ''}`}
              />
              <g className="bot-pupil-track">
                <circle cx="103" cy="108" r="5" fill="#082f49" />
                <circle cx="100.5" cy="105" r="2.7" fill="#ffffff" />
                <circle cx="106" cy="111.5" r="1.3" fill="#a5f3fc" />
              </g>

              <rect
                x="146"
                y="95"
                width="22"
                height="26"
                rx="11"
                fill="url(#eyeIris)"
                className={`bot-eye-glow ${isThinking ? 'bot-eye-glow--thinking' : ''}`}
              />
              <g className="bot-pupil-track">
                <circle cx="157" cy="108" r="5" fill="#082f49" />
                <circle cx="154.5" cy="105" r="2.7" fill="#ffffff" />
                <circle cx="160" cy="111.5" r="1.3" fill="#a5f3fc" />
              </g>
            </g>
          </g>

          <path
            className="bot-eye-track"
            d="M115 136 Q130 145 145 136"
            stroke="#22d3ee"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {isListening && (
        <div className="voice-bars" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      )}
    </div>
  )
})

export default RobotAvatar
