export const INITIAL_SUGGESTIONS = [
  'Hey!',
  'What can you do?',
  'Tell me a fun fact',
  'How does Voice Mode work?',
]

export function getSimpleReply(input) {
  const text = input.trim().toLowerCase()
  if (!text) return 'Ask me anything!'
  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return 'Hey! Systems online and ready. What are we building today?'
  }
  if (text.includes('what can you do')) {
    return 'I can chat with you here or listen to your voice in Voice Mode. Connect your AI API anytime for full answers!'
  }
  if (text.includes('fun fact') || text.includes('another fact') || text.includes('tech fact')) {
    return 'Fun fact: The first computer bug was an actual moth found in a Harvard Mark II relay in 1947!'
  }
  if (text.includes('name')) {
    return "I'm SayToAI — your interactive AI robot companion."
  }
  if (text.includes('voice')) {
    return 'Tap Voice at the top anytime to talk with me!'
  }
  if (text.includes('example')) {
    return 'For example, you can ask me to summarize notes, brainstorm ideas, or practice a speech using Voice Mode.'
  }
  if (text.includes('simple')) {
    return 'In short: type here or speak in Voice Mode, and I respond right away with helpful follow-ups.'
  }
  if (text.includes('next step')) {
    return 'Next step: connect your backend AI endpoint in getSimpleReply so every reply uses a live model.'
  }
  return `Got it: "${input.trim()}". Connect your AI backend API here for full live responses!`
}

export function getFollowUpSuggestions(messages) {
  if (messages.length <= 1) return INITIAL_SUGGESTIONS

  const lastAi = [...messages].reverse().find((m) => m.role === 'ai')
  const text = (lastAi?.text || '').toLowerCase()

  if (text.includes('building today') || text.includes('systems online')) {
    return [
      'Help me brainstorm an app idea',
      'What can you do?',
      'Tell me a fun fact',
      'How does Voice Mode work?',
    ]
  }
  if (text.includes('voice mode') || text.includes('tap voice')) {
    return [
      'What languages work in Voice?',
      'Give me an example',
      'Tell me a fun fact',
      'Explain in simple words',
    ]
  }
  if (text.includes('fun fact') || text.includes('moth')) {
    return [
      'Tell me another tech fact',
      'Explain why that happened',
      'What can you do?',
      'Give me an example',
    ]
  }
  if (text.includes('backend') || text.includes('connect your ai')) {
    return [
      'Explain in simple words',
      'Give me an example',
      'Show next steps',
      'Tell me a fun fact',
    ]
  }
  return [
    'Tell me more',
    'Give me an example',
    'Explain in simple words',
    'Show next steps',
  ]
}
