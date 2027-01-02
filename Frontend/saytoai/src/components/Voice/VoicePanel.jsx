import { useState, useEffect, useRef } from 'react'
import './VoicePanel.css'

const getSpeechRecognition = () =>
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

export default function VoicePanel({
  transcript,
  onTranscriptChange,
  isListening,
  onListeningChange,
  llm,
}) {
  const [errorNote, setErrorNote] = useState('')
  const [aiReply, setAiReply] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const recognitionRef = useRef(null)
  const hasSpeechApi = Boolean(getSpeechRecognition())

  useEffect(() => {
    const SpeechRecognition = getSpeechRecognition()
    if (!SpeechRecognition || !isListening) {
      recognitionRef.current?.stop()
      recognitionRef.current = null
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => {
      setErrorNote('')
    }

    recognition.onresult = (event) => {
      let text = ''
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript
      }
      onTranscriptChange(text.trim())
    }

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setErrorNote('Microphone access denied — showing listening animation')
      }
    }

    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      // Ignore if already started
    }

    return () => {
      recognition.stop()
      recognitionRef.current = null
    }
  }, [isListening, onTranscriptChange])

  async function handleAskAI() {
    const text = transcript.trim()
    if (!text || isGenerating) return
    setIsGenerating(true)
    setAiReply('')

    const reply = await llm.generateReply(
      [{ role: 'user', text }],
      text,
      (partial) => setAiReply(partial),
    )

    setAiReply(reply)
    setIsGenerating(false)
  }

  const statusNote = !isListening
    ? 'Paused — tap Resume to listen again'
    : errorNote
      ? errorNote
      : hasSpeechApi
        ? 'Listening to you... speak naturally'
        : 'Listening animation active (live mic not supported in this browser)'

  return (
    <section className="panel voice-panel" aria-label="Voice interface">
      <div className="panel-header">
        <span className="panel-header__title">Voice Link</span>
        <span className={`panel-header__badge ${isListening ? 'panel-header__badge--live' : ''}`}>
          {llm.status === 'loading'
            ? `Loading ${llm.progressPct}%`
            : isListening
              ? 'Live'
              : 'Paused'}
        </span>
      </div>

      {llm.status === 'loading' && (
        <div className="llm-progress" role="progressbar" aria-valuenow={llm.progressPct} aria-valuemin={0} aria-valuemax={100}>
          <div className="llm-progress__bar" style={{ width: `${llm.progressPct}%` }} />
          <span className="llm-progress__text">{llm.progressText}</span>
        </div>
      )}

      <div className="voice-status">
        <span className={`status-dot ${isListening ? 'status-dot--active' : ''}`} />
        <span>{statusNote}</span>
      </div>

      <div className="voice-transcript">
        {transcript ? (
          <p className="voice-transcript__text">“{transcript}”</p>
        ) : (
          <p className="voice-transcript__placeholder">
            {isListening ? 'Waiting for your voice...' : 'Microphone paused'}
          </p>
        )}
      </div>

      {aiReply && (
        <div className="voice-ai-reply" aria-live="polite">
          <span className="voice-ai-reply__label">AI Response</span>
          <p className="voice-ai-reply__text">{aiReply}</p>
        </div>
      )}

      <div className="voice-actions">
        <button
          type="button"
          className={`btn ${isListening ? 'btn--danger' : 'btn--primary'}`}
          onClick={() => onListeningChange(!isListening)}
        >
          {isListening ? 'Pause Listening' : 'Resume Listening'}
        </button>

        {transcript && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleAskAI}
            disabled={isGenerating}
          >
            {isGenerating ? 'Thinking...' : 'Ask AI'}
          </button>
        )}

        {transcript && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              onTranscriptChange('')
              setAiReply('')
            }}
          >
            Clear
          </button>
        )}
      </div>
    </section>
  )
}
