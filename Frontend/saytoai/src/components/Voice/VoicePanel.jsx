import { useState, useEffect, useRef, useCallback } from 'react'
import {
  isSpeechSynthesisSupported,
  getVoicesList,
  pickDefaultFemaleVoice,
  onVoicesChanged,
  speakText,
  stopSpeaking,
} from '../../utils/speechSynthesis'
import './VoicePanel.css'

const VOICE_STORAGE_KEY = 'saytoai_voice_uri_v1'

const getSpeechRecognition = () =>
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

const INITIAL_GREETING = 'Hey! How can I help you today?'

export default function VoicePanel({
  transcript,
  onTranscriptChange,
  isListening,
  onListeningChange,
  onSpeakingChange,
  llm,
}) {
  const [errorNote, setErrorNote] = useState('')
  const [aiReply, setAiReply] = useState(INITIAL_GREETING)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [voices, setVoices] = useState(() => getVoicesList())
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(() => {
    try {
      return localStorage.getItem(VOICE_STORAGE_KEY) || ''
    } catch {
      return ''
    }
  })

  const recognitionRef = useRef(null)
  const autoSendTimerRef = useRef(null)
  const greetedRef = useRef(false)
  const conversationRef = useRef([{ role: 'ai', text: INITIAL_GREETING }])
  const hasSpeechApi = Boolean(getSpeechRecognition())
  const hasTts = isSpeechSynthesisSupported()

  useEffect(() => {
    const syncVoices = (list) => {
      setVoices(list)
      setSelectedVoiceURI((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev
        return pickDefaultFemaleVoice(list)?.voiceURI || ''
      })
    }
    syncVoices(getVoicesList())
    return onVoicesChanged(syncVoices)
  }, [])

  const handleStopAudio = useCallback(() => {
    stopSpeaking()
    setIsSpeaking(false)
    onSpeakingChange?.(false)
  }, [onSpeakingChange])

  const playReplyAudio = useCallback(
    (text, overrideVoiceURI) => {
      if (!text) return
      speakText(text, {
        voiceURI: overrideVoiceURI ?? selectedVoiceURI,
        onStart: () => {
          setIsSpeaking(true)
          onSpeakingChange?.(true)
        },
        onEnd: () => {
          setIsSpeaking(false)
          onSpeakingChange?.(false)
        },
      })
    },
    [selectedVoiceURI, onSpeakingChange],
  )

  function handleVoiceChange(nextURI) {
    setSelectedVoiceURI(nextURI)
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, nextURI)
    } catch {
      // Ignore storage errors
    }
    if (autoSpeak && hasTts) {
      playReplyAudio('Hi! This is my new voice.', nextURI)
    }
  }

  // Greet the user out loud when entering Voice Mode
  useEffect(() => {
    if (!autoSpeak || !hasTts || greetedRef.current) return
    const timer = setTimeout(() => {
      greetedRef.current = true
      playReplyAudio(INITIAL_GREETING)
    }, 120)
    return () => clearTimeout(timer)
  }, [autoSpeak, hasTts, playReplyAudio])

  // Stop speech when leaving VoicePanel
  useEffect(() => {
    return () => {
      if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current)
      stopSpeaking()
      onSpeakingChange?.(false)
    }
  }, [onSpeakingChange])

  const askAndSpeak = useCallback(
    async (spokenText) => {
      const text = spokenText.trim()
      if (!text || isGenerating) return

      handleStopAudio()
      setIsGenerating(true)
      setAiReply('')

      const nextHistory = [...conversationRef.current, { role: 'user', text }]
      conversationRef.current = nextHistory

      const reply = await llm.generateReply(nextHistory, text, (partial) => {
        setAiReply(partial)
      })

      conversationRef.current = [...nextHistory, { role: 'ai', text: reply }]
      setAiReply(reply)
      onTranscriptChange('')
      setIsGenerating(false)

      if (autoSpeak && hasTts) {
        playReplyAudio(reply)
      }
    },
    [isGenerating, handleStopAudio, llm, onTranscriptChange, autoSpeak, hasTts, playReplyAudio],
  )

  useEffect(() => {
    const SpeechRecognition = getSpeechRecognition()
    // Pause mic while AI is speaking or thinking so the robot doesn't hear itself
    if (!SpeechRecognition || !isListening || isSpeaking || isGenerating) {
      recognitionRef.current?.stop()
      recognitionRef.current = null
      return
    }

    let cancelled = false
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
      const cleaned = text.trim()
      onTranscriptChange(cleaned)

      if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current)
      if (cleaned) {
        autoSendTimerRef.current = setTimeout(() => {
          void askAndSpeak(cleaned)
        }, 1100)
      }
    }

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setErrorNote('Microphone access denied — allow mic in browser')
      }
    }

    recognition.onend = () => {
      // Chrome stops recognition after silence; restart automatically if still listening
      if (!cancelled && isListening && !isSpeaking && !isGenerating) {
        try {
          recognition.start()
        } catch {
          // Ignore if already started
        }
      }
    }

    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      // Ignore if already started
    }

    return () => {
      cancelled = true
      if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current)
      recognition.onend = null
      recognition.stop()
      recognitionRef.current = null
    }
  }, [isListening, isSpeaking, isGenerating, onTranscriptChange, askAndSpeak])

  const statusNote = isGenerating
    ? 'Thinking...'
    : isSpeaking
      ? 'Speaking...'
      : !isListening
        ? 'Paused'
        : errorNote
          ? errorNote
          : hasSpeechApi
            ? 'Listening... just talk naturally'
            : 'Live mic not supported in this browser'

  return (
    <section className="panel voice-panel" aria-label="Voice interface">
      <div className="panel-header">
        <span className="panel-header__title">Voice Link</span>
        <div className="llm-controls">
          {hasTts && voices.length > 0 && (
            <select
              className="llm-select"
              value={selectedVoiceURI}
              onChange={(e) => handleVoiceChange(e.target.value)}
              aria-label="Select AI voice"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name.replace(/^Microsoft\s+/i, '').replace(/\s*-\s*English.*$/i, '')}
                </option>
              ))}
            </select>
          )}
          {hasTts && (
            <button
              type="button"
              className="llm-load-btn"
              onClick={() => {
                if (autoSpeak && isSpeaking) handleStopAudio()
                setAutoSpeak((v) => !v)
              }}
              title="Toggle AI voice output"
            >
              {autoSpeak ? '🔊 Voice On' : '🔇 Muted'}
            </button>
          )}
          <span className={`panel-header__badge ${isListening || isSpeaking ? 'panel-header__badge--live' : ''}`}>
            {isGenerating ? 'Thinking' : isSpeaking ? 'Speaking' : isListening ? 'Live' : 'Paused'}
          </span>
        </div>
      </div>

      <div className="voice-status">
        <span className={`status-dot ${isListening || isSpeaking ? 'status-dot--active' : ''}`} />
        <span>{statusNote}</span>
      </div>

      <div className="voice-transcript">
        {transcript ? (
          <p className="voice-transcript__text">“{transcript}”</p>
        ) : (
          <p className="voice-transcript__placeholder">
            {isListening ? 'Speak anytime...' : 'Microphone paused'}
          </p>
        )}
      </div>

      {aiReply && (
        <div className="voice-ai-reply" aria-live="polite">
          <div className="voice-ai-reply__top">
            <span className="voice-ai-reply__label">SayToAI</span>
          </div>
          <p className="voice-ai-reply__text">{aiReply}</p>
        </div>
      )}

      <div className="voice-actions">
        <button
          type="button"
          className={`btn ${isListening ? 'btn--danger' : 'btn--primary'}`}
          onClick={() => {
            if (isSpeaking) handleStopAudio()
            onListeningChange(!isListening)
          }}
        >
          {isListening ? 'Pause Mic' : 'Resume Mic'}
        </button>
      </div>
    </section>
  )
}
