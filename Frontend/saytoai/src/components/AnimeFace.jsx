import { memo, useEffect, useRef } from 'react'

/**
 * Fully Animated AI Robot Character:
 * - Anti-gravity hover float + pointer-tracking LED visor eyes + digital blinking
 * - Animated antenna beacon + pulsing chest AI core
 * - Thinking/loading mode: scanning visor + spinning core + rapid antenna signal
 * - Voice listening mode: lit ear sensors, sonar rings, digital waveform mouth & equalizer
 */
const AnimeFace = memo(function AnimeFace({ mode = 'idle', compact = false }) {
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
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.35)))
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.35)))
        el.style.setProperty('--look-x', `${(dx * 4).toFixed(2)}px`)
        el.style.setProperty('--look-y', `${(dy * 2.5).toFixed(2)}px`)
        el.style.setProperty('--tilt-x', `${(dx * 4).toFixed(2)}deg`)
      })
    }

    const handleLeave = () => {
      el.style.setProperty('--look-x', '0px')
      el.style.setProperty('--look-y', '0px')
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
      className={`anime-stage ${compact ? 'anime-stage--compact' : ''} anime-stage--${mode}`}
      aria-label={`AI Robot is ${mode}`}
    >
      {/* Voice listening sonar rings */}
      {isListening && (
        <div className="listen-rings" aria-hidden="true">
          <span className="listen-ring listen-ring--1" />
          <span className="listen-ring listen-ring--2" />
          <span className="listen-ring listen-ring--3" />
        </div>
      )}

      {/* Soft ambient glow behind robot */}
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
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Animated Antenna */}
        <g className="bot-antenna">
          <rect x="127" y="28" width="6" height="24" rx="3" fill="#64748b" />
          <circle
            className={isThinking || isListening ? 'bot-beacon bot-beacon--fast' : 'bot-beacon'}
            cx="130"
            cy="24"
            r="7"
            fill={isThinking ? '#fde047' : '#22d3ee'}
          />
          <circle cx="130" cy="24" r="12" stroke="#22d3ee" strokeWidth="1.5" opacity="0.4" />
        </g>

        {/* Robotic Torso / Shoulders */}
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

        {/* Chest AI Core */}
        <circle className="bot-core-ring" cx="130" cy="230" r="15" stroke="url(#botNeon)" strokeWidth="2.2" strokeDasharray="6 4" />
        <circle className="bot-core" cx="130" cy="230" r="11" fill="url(#coreGlow)" />
        <circle cx="130" cy="230" r="4.5" fill="#ffffff" />

        {/* Articulated Mechanical Neck */}
        <rect x="114" y="168" width="32" height="24" rx="6" fill="#334155" stroke="#1e293b" strokeWidth="2" />
        <line x1="116" y1="176" x2="144" y2="176" stroke="#64748b" strokeWidth="2" />
        <line x1="116" y1="183" x2="144" y2="183" stroke="#64748b" strokeWidth="2" />

        {/* Side Audio Sensor Ear-Pods */}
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

        {/* Robot Helmet Head */}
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
        {/* Metallic forehead highlight */}
        <path d="M96 58 Q130 52 164 58" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />

        {/* Dark Glass Visor Screen */}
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

        {/* Visor Scanline during thinking/loading */}
        {isThinking && (
          <rect className="bot-scanline" x="78" y="76" width="104" height="6" rx="3" fill="#22d3ee" opacity="0.45" />
        )}

        {/* Digital LED Eyes (pointer-tracking + digital blink) */}
        <g className="anime-eyes">
          <g className="anime-pupils">
            {isThinking ? (
              <>
                {/* Processing / focused eyes */}
                <rect x="92" y="104" width="22" height="8" rx="4" fill="#fde047" />
                <rect x="146" y="104" width="22" height="8" rx="4" fill="#fde047" />
              </>
            ) : isListening ? (
              <>
                {/* Happy attentive arched LED eyes */}
                <path d="M92 110 Q103 96 114 110" stroke="#22d3ee" strokeWidth="6" strokeLinecap="round" />
                <path d="M146 110 Q157 96 168 110" stroke="#22d3ee" strokeWidth="6" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* Glowing cyan LED pill eyes */}
                <rect x="94" y="96" width="18" height="24" rx="9" fill="#22d3ee" />
                <circle cx="100" cy="103" r="3" fill="#ffffff" opacity="0.85" />
                <rect x="148" y="96" width="18" height="24" rx="9" fill="#22d3ee" />
                <circle cx="154" cy="103" r="3" fill="#ffffff" opacity="0.85" />
              </>
            )}
          </g>
        </g>

        {/* Digital LED Mouth / Voice Waveform */}
        {isListening ? (
          <g className="bot-mouth-wave">
            <rect x="114" y="133" width="4" height="10" rx="2" fill="#22d3ee" />
            <rect x="122" y="129" width="4" height="18" rx="2" fill="#22d3ee" />
            <rect x="130" y="127" width="4" height="22" rx="2" fill="#a855f7" />
            <rect x="138" y="130" width="4" height="16" rx="2" fill="#22d3ee" />
            <rect x="146" y="134" width="4" height="8" rx="2" fill="#22d3ee" />
          </g>
        ) : isThinking ? (
          <g className="bot-mouth-dots">
            <circle cx="118" cy="138" r="3" fill="#fde047" />
            <circle cx="130" cy="138" r="3" fill="#fde047" />
            <circle cx="142" cy="138" r="3" fill="#fde047" />
          </g>
        ) : (
          <path
            d="M114 136 Q130 146 146 136"
            stroke="#22d3ee"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
      </svg>

      {/* Equalizer bars shown only while listening */}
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

export default AnimeFace
