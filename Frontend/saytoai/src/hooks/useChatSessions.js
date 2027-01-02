import { useState, useEffect, useCallback } from 'react'
import { loadSessions, saveSessions, createSession } from '../utils/sessionStorage'

export function useChatSessions() {
  const [sessions, setSessions] = useState(loadSessions)
  const [activeId, setActiveId] = useState(null)

  useEffect(() => {
    saveSessions(sessions)
  }, [sessions])

  const activeSession = sessions.find((s) => s.id === activeId) || null

  const createAndActivate = useCallback((mode) => {
    const fresh = createSession(mode)
    setSessions((prev) => [fresh, ...prev])
    setActiveId(fresh.id)
    return fresh
  }, [])

  const deleteById = useCallback(
    (id, onEmpty) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id)
        if (id === activeId) {
          if (next.length > 0) {
            setActiveId(next[0].id)
            onEmpty?.(next[0].mode)
          } else {
            setActiveId(null)
            onEmpty?.(null)
          }
        }
        return next
      })
    },
    [activeId],
  )

  const updateChatMessages = useCallback(
    (nextMessages, userPromptTitle) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeId) return s
          const nextTitle =
            userPromptTitle && (s.title === 'New Chat' || s.title === 'New Voice Session')
              ? userPromptTitle.slice(0, 34)
              : s.title
          return { ...s, messages: nextMessages, title: nextTitle, updatedAt: 'Just now' }
        }),
      )
    },
    [activeId],
  )

  const updateVoiceTranscript = useCallback(
    (nextTranscript) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeId) return s
          const nextTitle =
            nextTranscript && s.title === 'New Voice Session'
              ? nextTranscript.slice(0, 34)
              : s.title
          return { ...s, transcript: nextTranscript, title: nextTitle, updatedAt: 'Just now' }
        }),
      )
    },
    [activeId],
  )

  return {
    sessions,
    activeId,
    activeSession,
    setActiveId,
    createAndActivate,
    deleteById,
    updateChatMessages,
    updateVoiceTranscript,
  }
}
