import { hasHFToken, blobToBase64 } from './gemini'

export { hasHFToken }

function cleanBase64(b64) {
  if (!b64) return b64
  const cleaned = b64.includes(',') ? b64.split(',')[1] : b64
  return cleaned.replace(/\s/g, '')
}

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
