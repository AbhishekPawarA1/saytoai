const SYSTEM_PROMPT =
  'You are SayToAI, a helpful, concise, and friendly AI assistant. Keep answers clear and direct. At the very end of your response, on a new line, output:\n---SUGGESTIONS---\n["short follow-up 1", "short follow-up 2", "short follow-up 3"]\nMake the 3 suggestions short (3-6 words), relevant to your answer, and helpful for continuing the conversation.'

function extractReplyAndSuggestions(rawText) {
  const marker = '---SUGGESTIONS---'
  const idx = rawText.indexOf(marker)
  if (idx === -1) {
    return { reply: rawText.trim(), suggestions: [] }
  }

  const reply = rawText.slice(0, idx).trim()
  const tail = rawText.slice(idx + marker.length).trim()
  let suggestions = []
  try {
    const match = tail.match(/\[[\s\S]*\]/)
    if (match) {
      const parsed = JSON.parse(match[0])
      if (Array.isArray(parsed)) {
        suggestions = parsed.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      }
    }
  } catch {
    // Ignore malformed suggestion JSON
  }
  return { reply: reply || rawText.trim(), suggestions }
}

async function callGroq(groqKey, model, cleanMessages) {
  const send = async (targetModel) => {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: targetModel,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanMessages],
        temperature: 0.7,
        max_tokens: 450,
      }),
    })
    return res
  }

  let res = await send(model)

  // If the requested model name isn't available on this Groq key, query live models and retry
  if (res.status === 404 || res.status === 400) {
    const listRes = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${groqKey}` },
    })
    if (listRes.ok) {
      const listData = await listRes.json()
      const available = (listData?.data || []).find(
        (m) => m.id && !m.id.includes('whisper') && !m.id.includes('guard'),
      )
      if (available?.id) {
        model = available.id
        res = await send(model)
      }
    }
  }

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Groq error ${res.status}: ${errText}`)
  }

  const data = await res.json()
  const rawReply = data?.choices?.[0]?.message?.content?.trim()
  if (!rawReply) throw new Error('Empty reply from Groq')
  const { reply, suggestions } = extractReplyAndSuggestions(rawReply)
  return { reply, suggestions, provider: 'groq', model }
}

async function callGemini(geminiKey, cleanMessages, targetModel = 'gemini-3.5-flash-lite') {
  const contents = cleanMessages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const send = (mId) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mId)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
        }),
      },
    )

  let activeModel = targetModel
  let res = await send(activeModel)

  if (res.status === 404) {
    const listRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`,
    )
    if (listRes.ok) {
      const listData = await listRes.json()
      const found = (listData?.models || []).find(
        (m) =>
          m.name?.includes('flash') &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent'),
      )
      if (found?.name) {
        activeModel = found.name.replace(/^models\//, '')
        res = await send(activeModel)
      }
    }
  }

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Gemini error ${res.status}: ${errText}`)
  }

  const data = await res.json()
  const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!rawReply) throw new Error('Empty reply from Gemini')
  const { reply, suggestions } = extractReplyAndSuggestions(rawReply)
  return { reply, suggestions, provider: 'gemini', model: activeModel }
}

export async function handleChatRequest({ messages = [], model = 'gemini-3.5-flash-lite' }, env = process.env) {
  const groqKey = env.GROQ_API_KEY?.trim()
  const geminiKey = env.GEMINI_API_KEY?.trim()

  const cleanMessages = messages.slice(-10).map((m) => ({
    role: m.role === 'ai' || m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.text ?? m.content ?? ''),
  }))

  // 1. Prefer Gemini if selected (or if only Gemini key is configured)
  if (geminiKey && (model.startsWith('gemini') || !groqKey)) {
    try {
      return await callGemini(geminiKey, cleanMessages)
    } catch (err) {
      if (!groqKey) throw err
    }
  }

  // 2. Use Groq with auto-discovery fallback if a model name isn't found
  if (groqKey) {
    try {
      return await callGroq(
        groqKey,
        model.startsWith('gemini') ? 'meta-llama/llama-4-scout-17b-16e-instruct' : model,
        cleanMessages,
      )
    } catch (err) {
      if (geminiKey) {
        return await callGemini(geminiKey, cleanMessages)
      }
      throw err
    }
  }

  // 3. Try local Ollama on the host if running
  try {
    const res = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.2',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanMessages],
        stream: false,
      }),
      signal: AbortSignal.timeout(4000),
    })
    if (res.ok) {
      const data = await res.json()
      const reply = data?.message?.content?.trim()
      if (reply) return { reply, provider: 'ollama', model: 'llama3.2' }
    }
  } catch {
    // Ollama not running
  }

  throw new Error('Server key not configured. Add GROQ_API_KEY or GEMINI_API_KEY to .env')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const result = await handleChatRequest(body)
    res.status(200).json(result)
  } catch (err) {
    res.status(500).json({ error: err?.message || 'AI request failed' })
  }
}
