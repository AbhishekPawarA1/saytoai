const STORAGE_KEY = 'saytoai_history_v1'

export const DEFAULT_AI_MSG = {
  id: 1,
  role: 'ai',
  text: 'Hey! Type anything below or tap a quick prompt to start.',
}

const STARTER_SESSIONS = [
  {
    id: 'demo-chat-1',
    mode: 'chat',
    title: 'Welcome to SayToAI',
    updatedAt: 'Today',
    messages: [
      DEFAULT_AI_MSG,
      { id: 2, role: 'user', text: 'Hey!' },
      { id: 3, role: 'ai', text: 'Hey! Systems online and ready. What are we building today?' },
    ],
    transcript: '',
  },
  {
    id: 'demo-voice-1',
    mode: 'voice',
    title: 'Voice check-in',
    updatedAt: 'Today',
    messages: [DEFAULT_AI_MSG],
    transcript: 'Hello SayToAI, can you hear me?',
  },
]

export function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return STARTER_SESSIONS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : STARTER_SESSIONS
  } catch {
    return STARTER_SESSIONS
  }
}

export function saveSessions(sessions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  } catch {
    // Ignore storage quota errors
  }
}

export function createSession(mode) {
  return {
    id: `s-${Date.now()}`,
    mode,
    title: mode === 'voice' ? 'New Voice Session' : 'New Chat',
    updatedAt: 'Just now',
    messages: [DEFAULT_AI_MSG],
    transcript: '',
  }
}
