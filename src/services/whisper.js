import { hasHFToken, blobToBase64 } from './gemini'
import { cleanBase64 } from './mediaUtils.js'

export { hasHFToken }

export async function transcribeWithWhisper(audioBlob) {
  if (!hasHFToken()) return null

  try {
    const audioBase64 = await blobToBase64(audioBlob)
    const res = await fetch('/api/whisper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: cleanBase64(audioBase64),
        mimeType: audioBlob.type || 'audio/webm',
      }),
    })
    if (!res.ok) return null
    const { text } = await res.json()
    return text || null
  } catch {
    return null
  }
}
