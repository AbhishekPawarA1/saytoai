import { useState, useEffect } from 'react'
import './HomeHero.css'

export default function HomeHero({ onSelectMode }) {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [mobileNote, setMobileNote] = useState('')

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  async function handleMobileApp() {
    if (installPrompt) {
      await installPrompt.prompt()
      setInstallPrompt(null)
      return
    }
    setMobileNote(
      'On Android Chrome: tap ⋮ menu → "Install app" / "Add to Home screen" (or build an .apk via Capacitor).',
    )
  }

  return (
    <div className="home-controls">
      <div className="hero-badge">
        <span className="status-dot status-dot--active" />
        <span>AI Companion Online</span>
      </div>
      <h1 className="title">SayToAI</h1>
      <p className="subtitle">Pick a mode to start talking or typing with your AI</p>

      <div className="option-grid">
        <button
          type="button"
          className="option-card option-card--chat"
          onClick={() => onSelectMode('chat')}
        >
          <div className="option-card__top">
            <span className="option-card__icon" aria-hidden="true">💬</span>
            <span className="option-card__arrow" aria-hidden="true">→</span>
          </div>
          <span className="option-card__label">Chat Mode</span>
          <span className="option-card__desc">Instant text replies &amp; quick prompts</span>
        </button>

        <button
          type="button"
          className="option-card option-card--voice"
          onClick={() => onSelectMode('voice')}
        >
          <div className="option-card__top">
            <span className="option-card__icon" aria-hidden="true">🎙️</span>
            <span className="option-card__arrow" aria-hidden="true">→</span>
          </div>
          <span className="option-card__label">Voice Mode</span>
          <span className="option-card__desc">Live speech listening &amp; audio wave</span>
        </button>
      </div>

      <div className="mobile-install">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={handleMobileApp}
        >
          📱 Install Mobile App
        </button>
        {mobileNote && <p className="mobile-install__note">{mobileNote}</p>}
      </div>
    </div>
  )
}
