import { useState } from 'react'
import AnimeFace from './components/AnimeFace'
import ChatPanel from './components/ChatPanel'
import VoicePanel from './components/VoicePanel'
import './App.css'

export default function App() {
  const [mode, setMode] = useState(null)
  const [isListening, setIsListening] = useState(true)
  const [isChatLoading, setIsChatLoading] = useState(false)

  const faceMode =
    mode === null
      ? 'idle'
      : mode === 'voice'
        ? isListening
          ? 'listening'
          : 'idle'
        : isChatLoading
          ? 'charging'
          : 'chat'

  function selectMode(nextMode) {
    setMode(nextMode)
    setIsChatLoading(false)
    if (nextMode === 'voice') {
      setIsListening(true)
    }
  }

  return (
    <main className="app">
      {mode !== null && (
        <header className="top-bar">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => selectMode(null)}
          >
            ← Back
          </button>
          <div className="mode-switch" role="tablist" aria-label="AI Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'chat'}
              className={`mode-pill ${mode === 'chat' ? 'mode-pill--active' : ''}`}
              onClick={() => selectMode('chat')}
            >
              Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'voice'}
              className={`mode-pill ${mode === 'voice' ? 'mode-pill--active' : ''}`}
              onClick={() => selectMode('voice')}
            >
              Voice
            </button>
          </div>
        </header>
      )}

      <div className={`stage ${mode ? 'stage--active' : 'stage--home'}`}>
        <AnimeFace mode={faceMode} compact={mode === 'chat'} />

        {mode === null && (
          <div className="home-controls">
            <h1 className="title">SayToAI</h1>
            <p className="subtitle">Choose how you want to interact</p>
            <div className="option-grid">
              <button
                type="button"
                className="option-card"
                onClick={() => selectMode('chat')}
              >
                <span className="option-card__icon" aria-hidden="true">💬</span>
                <span className="option-card__label">Chat</span>
                <span className="option-card__desc">Type &amp; read replies</span>
              </button>

              <button
                type="button"
                className="option-card option-card--voice"
                onClick={() => selectMode('voice')}
              >
                <span className="option-card__icon" aria-hidden="true">🎙️</span>
                <span className="option-card__label">Voice</span>
                <span className="option-card__desc">Talk &amp; AI listens</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'chat' && (
          <ChatPanel
            isLoading={isChatLoading}
            onLoadingChange={setIsChatLoading}
          />
        )}

        {mode === 'voice' && (
          <VoicePanel
            isListening={isListening}
            onListeningChange={setIsListening}
          />
        )}
      </div>
    </main>
  )
}
