import { useState, useCallback } from 'react'
import {
  hasWebGPU,
  getOrCreateEngine,
  resetEngine,
  streamWebLLMReply,
} from '../services/webLlmService'

export const AI_MODELS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Latest)' },
  { id: 'meta-llama/llama-4-scout-17b-16e-instruct', label: 'Llama 4 Scout (Fast)' },
  { id: 'qwen/qwen3-32b', label: 'Qwen 3 32B (Smart)' },
  { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (Reasoning)' },
]

export function useWebLLM() {
  const [modelId, setModelId] = useState(AI_MODELS[0].id)
  const [status, setStatus] = useState('ready') // 'ready' | 'loading' | 'idle' | 'fallback'
  const [progressText, setProgressText] = useState('')
  const [progressPct, setProgressPct] = useState(0)
  const [aiSuggestions, setAiSuggestions] = useState([])
  const webGpuSupported = hasWebGPU()

  const handleProgress = useCallback((report) => {
    setProgressText(report.text || 'Loading model...')
    if (typeof report.progress === 'number') {
      setProgressPct(Math.round(report.progress * 100))
    }
  }, [])

  const loadModel = useCallback(async () => {
    if (!webGpuSupported) return false
    setStatus('loading')
    setProgressPct(0)
    setProgressText('Initializing WebLLM...')
    try {
      await getOrCreateEngine(undefined, handleProgress)
      setStatus('ready')
      setProgressPct(100)
      setProgressText('WebLLM Ready')
      return true
    } catch {
      setStatus('ready')
      setProgressText('')
      return false
    }
  }, [webGpuSupported, handleProgress])

  const changeModel = useCallback((nextId) => {
    resetEngine()
    setModelId(nextId)
    setStatus('ready')
    setProgressPct(0)
    setProgressText('')
  }, [])

  const generateReply = useCallback(
    async (historyMessages, _userText, onToken) => {
      // 1. Zero-key server proxy (/api/chat) — works for every user with no key prompt
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelId,
            messages: historyMessages,
          }),
          signal: AbortSignal.timeout(20000),
        })

        if (res.ok) {
          const data = await res.json()
          if (data?.reply) {
            setAiSuggestions(Array.isArray(data.suggestions) ? data.suggestions : [])
            onToken?.(data.reply)
            return data.reply
          }
        } else {
          const errData = await res.json().catch(() => ({}))
          if (errData?.error) {
            setProgressText(errData.error)
          }
        }
      } catch {
        // Fall through to browser WebLLM if /api/chat is unreachable
      }

      // 2. Fallback to browser WebLLM if WebGPU is available
      if (webGpuSupported) {
        try {
          return await streamWebLLMReply(historyMessages, undefined, onToken, handleProgress)
        } catch {
          // Continue to helpful status message
        }
      }

      const fallbackMsg =
        progressText ||
        'AI server is not configured yet. Add GROQ_API_KEY or GEMINI_API_KEY in .env (server-side only—users never need a key).'
      onToken?.(fallbackMsg)
      return fallbackMsg
    },
    [modelId, webGpuSupported, progressText, handleProgress],
  )

  return {
    modelId,
    status,
    progressText,
    progressPct,
    aiSuggestions,
    webGpuSupported,
    loadModel,
    changeModel,
    generateReply,
  }
}
