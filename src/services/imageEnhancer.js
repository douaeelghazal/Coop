import { hasStabilityKey } from './gemini'
import { cleanBase64 } from './mediaUtils.js'

export const canEnhance = () => hasStabilityKey()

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
