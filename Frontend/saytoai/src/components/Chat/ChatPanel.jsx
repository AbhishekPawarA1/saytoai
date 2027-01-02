import { useState, useRef, useEffect, useCallback } from 'react'
import { getFollowUpSuggestions } from '../../utils/aiResponses'
import { AI_MODELS } from '../../hooks/useWebLLM'
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '../../utils/speechSynthesis'
import ChatScrollbar from './ChatScrollbar'
import './ChatPanel.css'

export default function ChatPanel({
  messages,
  onMessagesChange,
  isLoading,
  onLoadingChange,
  llm,
}) {
  const [input, setInput] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [speakingId, setSpeakingId] = useState(null)
  const [streamingText, setStreamingText] = useState('')
  const [canScroll, setCanScroll] = useState(false)
  const [isScrolling, setIsScrolling] = useState(false)
  const listRef = useRef(null)
  const trackRef = useRef(null)
  const scrollTimeoutRef = useRef(null)
  const copyTimerRef = useRef(null)

  const syncScroll = useCallback(() => {
    const el = listRef.current
    if (!el) return
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll <= 4) {
      setCanScroll(false)
      trackRef.current?.style.setProperty('--scroll-ratio', '1')
    } else {
      setCanScroll(true)
      const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll))
      trackRef.current?.style.setProperty('--scroll-ratio', ratio.toFixed(4))
    }
  }, [])

  useEffect(() => {
    const el = listRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
      syncScroll()
    }
  }, [messages, streamingText, isLoading, syncScroll])

  useEffect(() => {
    return () => {
      stopSpeaking()
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  function handleSpeakToggle(id, text) {
    if (speakingId === id) {
      stopSpeaking()
      setSpeakingId(null)
      return
    }
    speakText(text, {
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId(null),
    })
  }

  async function handleCopy(id, text) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopiedId(id)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 1600)
  }

  function handleScroll() {
    syncScroll()
    setIsScrolling(true)
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current)
    scrollTimeoutRef.current = setTimeout(() => setIsScrolling(false), 240)
  }

  const handleScrollToRatio = useCallback((pct) => {
    const el = listRef.current
    if (!el) return
    el.scrollTop = pct * (el.scrollHeight - el.clientHeight)
    trackRef.current?.style.setProperty('--scroll-ratio', pct.toFixed(4))
  }, [])

  async function sendText(rawText) {
    const trimmed = rawText.trim()
    if (!trimmed || isLoading) return

    const userMsg = { id: Date.now(), role: 'user', text: trimmed }
    const nextWithUser = [...messages, userMsg]
    onMessagesChange(nextWithUser, trimmed)
    setInput('')
    setStreamingText('')
    onLoadingChange?.(true)

    const finalReply = await llm.generateReply(nextWithUser, trimmed, (partial) => {
      setStreamingText(partial)
    })

    const replyMsg = { id: Date.now() + 1, role: 'ai', text: finalReply }
    setStreamingText('')
    onMessagesChange([...nextWithUser, replyMsg])
    onLoadingChange?.(false)
  }

  function handleSend(e) {
    e.preventDefault()
    sendText(input)
  }

  const badgeLabel =
    llm.status === 'loading'
      ? `Loading ${llm.progressPct}%`
      : isLoading
        ? 'Thinking'
        : 'AI Ready'

  return (
    <section className="panel chat-panel" aria-label="Chat interface">
      <div className="panel-header">
        <span className="panel-header__title">Neural Chat</span>

        <div className="llm-controls">
          <select
            className="llm-select"
            value={llm.modelId}
            onChange={(e) => llm.changeModel(e.target.value)}
            disabled={llm.status === 'loading' || isLoading}
            aria-label="Select AI model"
          >
            {AI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <span
            className={`panel-header__badge ${
              isLoading || llm.status === 'loading'
                ? 'panel-header__badge--busy'
                : 'panel-header__badge--live'
            }`}
          >
            {badgeLabel}
          </span>
        </div>
      </div>

      {llm.status === 'loading' && (
        <div className="llm-progress" role="progressbar" aria-valuenow={llm.progressPct} aria-valuemin={0} aria-valuemax={100}>
          <div className="llm-progress__bar" style={{ width: `${llm.progressPct}%` }} />
          <span className="llm-progress__text">{llm.progressText}</span>
        </div>
      )}

      <div className="chat-body">
        <div
          className="chat-messages"
          ref={listRef}
          onScroll={handleScroll}
        >
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-row chat-row--${msg.role}`}>
              <div className="chat-meta">
                <span className="chat-tag">{msg.role === 'ai' ? 'AI' : 'You'}</span>
                <button
                  type="button"
                  className={`chat-copy-btn ${copiedId === msg.id ? 'chat-copy-btn--copied' : ''}`}
                  onClick={() => handleCopy(msg.id, msg.text)}
                  aria-label={msg.role === 'ai' ? 'Copy AI response' : 'Copy your prompt'}
                >
                  {copiedId === msg.id ? '✓ Copied' : 'Copy'}
                </button>
                {msg.role === 'ai' && isSpeechSynthesisSupported() && (
                  <button
                    type="button"
                    className={`chat-copy-btn ${speakingId === msg.id ? 'chat-copy-btn--copied' : ''}`}
                    onClick={() => handleSpeakToggle(msg.id, msg.text)}
                    aria-label={speakingId === msg.id ? 'Stop speaking' : 'Listen to AI response'}
                  >
                    {speakingId === msg.id ? '⏹ Stop' : '🔊 Listen'}
                  </button>
                )}
              </div>
              <div className={`chat-bubble chat-bubble--${msg.role}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="chat-row chat-row--ai">
              <span className="chat-tag">AI</span>
              {streamingText ? (
                <div className="chat-bubble chat-bubble--ai">{streamingText}</div>
              ) : (
                <div className="chat-bubble chat-bubble--ai chat-bubble--loading" aria-label="Thinking">
                  <span className="typing-dots">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <ChatScrollbar
          canScroll={canScroll}
          isScrolling={isScrolling}
          trackRef={trackRef}
          onScrollToRatio={handleScrollToRatio}
        />
      </div>

      {!isLoading && messages[messages.length - 1]?.role === 'ai' && (
        <div className="quick-prompts" aria-label="Suggested follow-ups">
          {(llm.aiSuggestions?.length > 0
            ? llm.aiSuggestions
            : getFollowUpSuggestions(messages)
          ).map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="chip-btn"
              onClick={() => sendText(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input"
          placeholder="Ask SayToAI anything..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          autoFocus
        />
        <button type="submit" className="btn btn--primary" disabled={!input.trim() || isLoading}>
          {isLoading ? '...' : 'Send'}
        </button>
      </form>
    </section>
  )
}
