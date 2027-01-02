import { useState, useEffect } from 'react'
import RobotAvatar from './components/RobotAvatar/RobotAvatar'
import HomeHero from './components/Home/HomeHero'
import ChatPanel from './components/Chat/ChatPanel'
import VoicePanel from './components/Voice/VoicePanel'
import HistorySidebar from './components/History/HistorySidebar'
import { useChatSessions } from './hooks/useChatSessions'
import { useWebLLM } from './hooks/useWebLLM'
import './styles/animations.css'
import './App.css'

export default function App() {
  const [mode, setMode] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 820 : true,
  )
  const [isListening, setIsListening] = useState(true)
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false)
  const [isChatLoading, setIsChatLoading] = useState(false)

  // Keep workspace height synced to the visible area above mobile keyboards (like ChatGPT/Gemini)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return

    const syncHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${vv.height}px`)
      window.scrollTo(0, 0)
    }

    syncHeight()
    vv.addEventListener('resize', syncHeight)
    return () => {
      vv.removeEventListener('resize', syncHeight)
      document.documentElement.style.removeProperty('--app-height')
    }
  }, [])
  const llm = useWebLLM()

  const {
    sessions,
    activeId,
    activeSession,
    setActiveId,
    createAndActivate,
    deleteById,
    updateChatMessages,
    updateVoiceTranscript,
  } = useChatSessions()

  const faceMode =
    mode === null
      ? 'idle'
      : mode === 'voice'
        ? isVoiceSpeaking
          ? 'speaking'
          : isListening
            ? 'listening'
            : 'idle'
        : isChatLoading
          ? 'charging'
          : 'chat'

  function startNewSession(targetMode) {
    createAndActivate(targetMode)
    setMode(targetMode)
    setIsChatLoading(false)
    if (targetMode === 'voice') setIsListening(true)
  }

  function handleSelectSession(id) {
    const found = sessions.find((s) => s.id === id)
    if (!found) return
    setActiveId(found.id)
    setMode(found.mode)
    setIsChatLoading(false)
    if (found.mode === 'voice') setIsListening(true)
    if (window.innerWidth < 820) setSidebarOpen(false)
  }

  function switchModeTab(nextMode) {
    if (nextMode === mode) return
    startNewSession(nextMode)
  }

  return (
    <div
      className={`layout-shell ${mode !== null ? 'layout-shell--workspace' : ''} ${mode !== null && !sidebarOpen ? 'layout-shell--sidebar-closed' : ''}`}
    >
      {mode !== null && (
        <HistorySidebar
          sessions={sessions}
          activeId={activeId}
          isOpen={sidebarOpen}
          onSelectSession={handleSelectSession}
          onNewSession={() => startNewSession(mode)}
          onDeleteSession={(id) => deleteById(id, setMode)}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      <main className="app">
        {mode !== null && (
          <header className="top-bar">
            <div className="top-bar__left">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label="Toggle history sidebar"
                title="History"
              >
                ☰
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setMode(null)}
              >
                ← Home
              </button>
            </div>

            <div className="brand-mini" aria-hidden="true">
              <span className="status-dot status-dot--active" />
              <span>SayToAI</span>
            </div>

            <div className="mode-switch" role="tablist" aria-label="AI Mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'chat'}
                className={`mode-pill ${mode === 'chat' ? 'mode-pill--active' : ''}`}
                onClick={() => switchModeTab('chat')}
              >
                Chat
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'voice'}
                className={`mode-pill ${mode === 'voice' ? 'mode-pill--active' : ''}`}
                onClick={() => switchModeTab('voice')}
              >
                Voice
              </button>
            </div>
          </header>
        )}

        <div className={`stage ${mode ? 'stage--active' : 'stage--home'}`}>
          <RobotAvatar
            mode={faceMode}
            compact={mode === 'chat'}
            voice={mode === 'voice'}
          />

          {mode === null && <HomeHero onSelectMode={startNewSession} />}

          {mode === 'chat' && activeSession && (
            <ChatPanel
              messages={activeSession.messages}
              onMessagesChange={updateChatMessages}
              isLoading={isChatLoading}
              onLoadingChange={setIsChatLoading}
              llm={llm}
            />
          )}

          {mode === 'voice' && activeSession && (
            <VoicePanel
              transcript={activeSession.transcript}
              onTranscriptChange={updateVoiceTranscript}
              isListening={isListening}
              onListeningChange={setIsListening}
              onSpeakingChange={setIsVoiceSpeaking}
              llm={llm}
            />
          )}
        </div>
      </main>
    </div>
  )
}
