import { hasStabilityKey } from './gemini'

export const canEnhance = () => hasStabilityKey()

function cleanBase64(b64) {
  if (!b64) return b64
  const cleaned = b64.includes(',') ? b64.split(',')[1] : b64
  return cleaned.replace(/\s/g, '')
}

export async function enhanceProductImage(base64, mimeType) {
  if (!canEnhance()) return null

  try {
    const res = await fetch('/api/enhance-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64: cleanBase64(base64), mimeType }),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (e) {
    console.warn('[SawtCoop] Image enhancement failed:', e.message)
    return null
  }
}
