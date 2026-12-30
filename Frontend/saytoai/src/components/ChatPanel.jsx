import { useState, useRef, useEffect } from 'react'

function getSimpleReply(input) {
  const text = input.trim().toLowerCase()
  if (!text) return 'Ask me anything!'
  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return 'Hey! Good to see you. What are we working on today?'
  }
  if (text.includes('name')) {
    return "I'm SayToAI — your cyber-anime AI companion."
  }
  if (text.includes('voice')) {
    return 'Tap Voice at the top anytime to talk with me!'
  }
  return `Got it: "${input.trim()}". Connect your AI backend API here for full live responses!`
}

export default function ChatPanel({ isLoading, onLoadingChange }) {
  const [messages, setMessages] = useState([
    { id: 1, role: 'ai', text: 'Hey! Type anything below and I will help you out.' },
  ])
  const [input, setInput] = useState('')
  const listRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, isLoading])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function handleSend(e) {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    const userMsg = { id: Date.now(), role: 'user', text: trimmed }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    onLoadingChange?.(true)
    timerRef.current = setTimeout(() => {
      const reply = { id: Date.now() + 1, role: 'ai', text: getSimpleReply(trimmed) }
      setMessages((prev) => [...prev, reply])
      onLoadingChange?.(false)
    }, 950)
  }

  return (
    <section className="panel chat-panel" aria-label="Chat interface">
      <div className="chat-messages" ref={listRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble chat-bubble--${msg.role}`}>
            {msg.text}
          </div>
        ))}
        {isLoading && (
          <div className="chat-bubble chat-bubble--ai chat-bubble--loading">
            Thinking...
          </div>
        )}
      </div>

      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          autoFocus
        />
        <button type="submit" className="btn btn--primary" disabled={!input.trim() || isLoading}>
          {isLoading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}
