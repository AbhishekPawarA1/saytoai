let activeUtterance = null

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function stopSpeaking() {
  if (!isSpeechSynthesisSupported()) return
  activeUtterance = null
  window.speechSynthesis.cancel()
}

const FEMALE_VOICE_HINT =
  /aria|jenny|natasha|sonia|libby|samantha|victoria|karen|zira|hazel|susan|female|google us english|google uk english female/i

export function getVoicesList() {
  if (!isSpeechSynthesisSupported()) return []
  const voices = window.speechSynthesis.getVoices()
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  return english.length > 0 ? english : voices
}

export function pickDefaultFemaleVoice(voices = getVoicesList()) {
  if (!voices.length) return null
  return (
    voices.find((v) => /natural|online/i.test(v.name) && FEMALE_VOICE_HINT.test(v.name)) ||
    voices.find((v) => FEMALE_VOICE_HINT.test(v.name)) ||
    voices.find((v) => /natural|google/i.test(v.name)) ||
    voices[0]
  )
}

export function onVoicesChanged(callback) {
  if (!isSpeechSynthesisSupported()) return () => {}
  const synth = window.speechSynthesis
  const handler = () => callback(getVoicesList())
  synth.addEventListener?.('voiceschanged', handler)
  return () => synth.removeEventListener?.('voiceschanged', handler)
}

export function speakText(
  text,
  { voiceURI = '', onStart, onEnd, rate = 0.96, pitch = 1.05 } = {},
) {
  if (!isSpeechSynthesisSupported() || !text?.trim()) {
    onEnd?.()
    return false
  }

  const synth = window.speechSynthesis
  const hadActive = synth.speaking || synth.pending
  if (hadActive) {
    synth.cancel()
  }

  const runSpeak = () => {
    if (synth.paused) synth.resume()

    const utterance = new SpeechSynthesisUtterance(text.trim())
    utterance.lang = 'en-US'
    utterance.rate = rate
    utterance.pitch = pitch

    const voices = getVoicesList()
    const chosen =
      (voiceURI && voices.find((v) => v.voiceURI === voiceURI)) ||
      pickDefaultFemaleVoice(voices)
    if (chosen) {
      utterance.voice = chosen
      utterance.lang = chosen.lang || 'en-US'
    }

    // Keep reference so Chrome doesn't garbage-collect the utterance before it finishes
    activeUtterance = utterance

    let finished = false
    let safetyTimer = 0
    const finish = () => {
      if (finished) return
      finished = true
      if (safetyTimer) clearTimeout(safetyTimer)
      if (activeUtterance === utterance) activeUtterance = null
      onEnd?.()
    }

    utterance.onstart = () => {
      onStart?.()
      safetyTimer = setTimeout(finish, Math.max(4000, text.trim().length * 95))
    }
    utterance.onend = finish
    utterance.onerror = finish

    synth.speak(utterance)
  }

  if (hadActive) {
    setTimeout(runSpeak, 60)
  } else {
    runSpeak()
  }
  return true
}
