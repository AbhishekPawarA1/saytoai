import { CreateMLCEngine } from '@mlc-ai/web-llm'

export const WEBLLM_MODELS = [
  { id: 'SmolLM2-360M-Instruct-q4f16_1-MLC', label: 'SmolLM2 360M (Ultra Fast)' },
  { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', label: 'Qwen 2.5 0.5B (Fast)' },
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', label: 'Llama 3.2 1B (Smart)' },
  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', label: 'Llama 3.2 3B (Pro)' },
]

export const DEFAULT_MODEL_ID = WEBLLM_MODELS[0].id

const SYSTEM_PROMPT =
  'You are SayToAI, a helpful, concise, and friendly AI assistant. Keep answers clear and direct.'

let enginePromise = null
let activeModelId = null

export function hasWebGPU() {
  return typeof navigator !== 'undefined' && Boolean(navigator.gpu)
}

export function resetEngine() {
  enginePromise = null
  activeModelId = null
}

export async function getOrCreateEngine(modelId = DEFAULT_MODEL_ID, onProgress) {
  if (!hasWebGPU()) {
    throw new Error('WebGPU is not supported in this browser.')
  }

  if (enginePromise && activeModelId === modelId) {
    return enginePromise
  }

  resetEngine()
  activeModelId = modelId

  let lastProgressPct = 0
  let stallTimer = 0

  const loadPromise = CreateMLCEngine(modelId, {
    initProgressCallback: (report) => {
      if (typeof report.progress === 'number' && report.progress > 0) {
        lastProgressPct = report.progress
        if (stallTimer) {
          clearTimeout(stallTimer)
          stallTimer = 0
        }
      }
      onProgress?.(report)
    },
  })

  const timeoutPromise = new Promise((_, reject) => {
    stallTimer = setTimeout(() => {
      if (lastProgressPct === 0) {
        reject(new Error('WebLLM download stalled at 0% (huggingface.co may be slow or blocked)'))
      }
    }, 45000)
  })

  enginePromise = Promise.race([loadPromise, timeoutPromise])
    .then((engine) => {
      if (stallTimer) clearTimeout(stallTimer)
      return engine
    })
    .catch((err) => {
      if (stallTimer) clearTimeout(stallTimer)
      resetEngine()
      throw err
    })

  return enginePromise
}

export async function streamWebLLMReply(historyMessages, modelId, onToken, onProgress) {
  const engine = await getOrCreateEngine(modelId, onProgress)

  const formatted = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...historyMessages.slice(-10).map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.text,
    })),
  ]

  const chunks = await engine.chat.completions.create({
    messages: formatted,
    temperature: 0.7,
    max_tokens: 320,
    stream: true,
  })

  let fullText = ''
  for await (const chunk of chunks) {
    const delta = chunk.choices?.[0]?.delta?.content || ''
    if (delta) {
      fullText += delta
      onToken?.(fullText)
    }
  }

  return fullText.trim() || 'I am ready—ask me anything!'
}
