import { useState, useRef, useEffect, useCallback } from 'react'
import { getSimpleReply, getFollowUpSuggestions } from '../../utils/aiResponses'
import ChatScrollbar from './ChatScrollbar'
import './ChatPanel.css'

export default function ChatPanel({
  messages,
  onMessagesChange,
  isLoading,
  onLoadingChange,
}) {
  const [input, setInput] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [scrollState, setScrollState] = useState({ ratio: 1, canScroll: false })
  const [isScrolling, setIsScrolling] = useState(false)
  const listRef = useRef(null)
  const timerRef = useRef(null)
  const scrollTimeoutRef = useRef(null)
  const copyTimerRef = useRef(null)

  const syncScroll = useCallback(() => {
    const el = listRef.current
    if (!el) return
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll <= 4) {
      setScrollState({ ratio: 1, canScroll: false })
    } else {
      setScrollState({
        ratio: Math.max(0, Math.min(1, el.scrollTop / maxScroll)),
        canScroll: true,
      })
    }
  }, [])

  useEffect(() => {
    const el = listRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
      syncScroll()
    }
  }, [messages, isLoading, syncScroll])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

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

  function handleScrollToRatio(pct) {
    const el = listRef.current
    if (!el) return
    el.scrollTop = pct * (el.scrollHeight - el.clientHeight)
  }

  function sendText(rawText) {
    const trimmed = rawText.trim()
    if (!trimmed || isLoading) return

    const userMsg = { id: Date.now(), role: 'user', text: trimmed }
    const nextWithUser = [...messages, userMsg]
    onMessagesChange(nextWithUser, trimmed)
    setInput('')

    onLoadingChange?.(true)
    timerRef.current = setTimeout(() => {
      const reply = { id: Date.now() + 1, role: 'ai', text: getSimpleReply(trimmed) }
      onMessagesChange([...nextWithUser, reply])
      onLoadingChange?.(false)
    }, 900)
  }

  function handleSend(e) {
    e.preventDefault()
    sendText(input)
  }

  return (
    <section className="panel chat-panel" aria-label="Chat interface">
      <div className="panel-header">
        <span className="panel-header__title">Neural Chat</span>
        <span className={`panel-header__badge ${isLoading ? 'panel-header__badge--busy' : ''}`}>
          {isLoading ? 'Processing' : 'Ready'}
        </span>
      </div>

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
                {msg.role === 'ai' && (
                  <button
                    type="button"
                    className={`chat-copy-btn ${copiedId === msg.id ? 'chat-copy-btn--copied' : ''}`}
                    onClick={() => handleCopy(msg.id, msg.text)}
                    aria-label="Copy AI response"
                  >
                    {copiedId === msg.id ? '✓ Copied' : 'Copy'}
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
              <div className="chat-bubble chat-bubble--ai chat-bubble--loading" aria-label="Thinking">
                <span className="typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}
        </div>

        <ChatScrollbar
          ratio={scrollState.ratio}
          canScroll={scrollState.canScroll}
          isScrolling={isScrolling}
          onScrollToRatio={handleScrollToRatio}
        />
      </div>

      {!isLoading && messages[messages.length - 1]?.role === 'ai' && (
        <div className="quick-prompts" aria-label="Suggested follow-ups">
          {getFollowUpSuggestions(messages).map((prompt) => (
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
