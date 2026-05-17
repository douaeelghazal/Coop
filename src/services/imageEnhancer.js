import { GoogleGenerativeAI } from '@google/generative-ai'

const GEMINI_KEY  = import.meta.env.VITE_GEMINI_API_KEY
const HF_TOKEN    = import.meta.env.VITE_HF_TOKEN
const NVIDIA_KEY  = import.meta.env.VITE_NVIDIA_API_KEY
const CAPTION_URL = '/hf-inference/models/Salesforce/blip-image-captioning-large'
const FLUX_URL    = '/nvidia-flux/v1/genai/black-forest-labs/flux.1-schnell'

export const canEnhance = () =>
  Boolean(NVIDIA_KEY && NVIDIA_KEY !== 'YOUR_NVIDIA_KEY_HERE' &&
          (GEMINI_KEY || HF_TOKEN))

// Primary: Gemini describes the image in detail
async function describeWithGemini(base64, mimeType) {
  if (!GEMINI_KEY || GEMINI_KEY === 'YOUR_GEMINI_API_KEY_HERE') return null

  const genAI = new GoogleGenerativeAI(GEMINI_KEY)
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' })

  const prompt =
    'Analyze this product image in extreme detail. Write a professional text-to-image prompt ' +
    'describing the main subject, materials, colors, background, lighting and camera angle. ' +
    'Append: "professional e-commerce product photography, clean white background, ' +
    'studio lighting, sharp focus, Moroccan artisan product, high quality." ' +
    'CRITICAL: output ONLY the description, no extra text.'

  const result = await model.generateContent([
    { text: prompt },
    { inlineData: { mimeType, data: base64 } },
  ])

  const desc = result.response.text().trim().slice(0, 800)
  console.log('[Tiziri] Gemini description:', desc.slice(0, 100))
  return desc
}

// Fallback: BLIP captions the image when Gemini quota is exhausted
async function describeWithBLIP(base64, mimeType) {
  if (!HF_TOKEN || HF_TOKEN === 'YOUR_HF_TOKEN_HERE') return null

  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const blob  = new Blob([bytes], { type: mimeType })

  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    const res = await fetch(CAPTION_URL, {
      method:  'POST',
      headers: { Authorization: `Bearer ${HF_TOKEN}` },
      body:    blob,
    })

    if (res.status === 503) {
      const body = await res.json().catch(() => ({}))
      const wait = Math.min((body.estimated_time ?? 20) * 1000, deadline - Date.now())
      if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      continue
    }

    if (!res.ok) {
      console.warn('[Tiziri] BLIP error:', res.status)
      return null
    }

    const data    = await res.json()
    const caption = Array.isArray(data) ? data[0]?.generated_text : data?.generated_text
    if (!caption) { console.warn('[Tiziri] BLIP: empty caption', data); return null }

    console.log('[Tiziri] BLIP caption:', caption)
    return (
      caption +
      ', professional e-commerce product photography, clean white background, ' +
      'studio lighting, sharp focus, Moroccan artisan handcraft, high quality'
    )
  }

  return null
}

// Tries Gemini first, falls back to BLIP on quota error
async function describeImage(base64, mimeType) {
  try {
    const desc = await describeWithGemini(base64, mimeType)
    if (desc) return desc
  } catch (e) {
    console.warn('[Tiziri] Gemini description failed, falling back to BLIP:', e.message)
  }
  return describeWithBLIP(base64, mimeType)
}

// NVIDIA FLUX generates a professional marketing photo from the description
async function generateWithFlux(prompt) {
  const res = await fetch(FLUX_URL, {
    method:  'POST',
    headers: {
      Authorization:  `Bearer ${NVIDIA_KEY}`,
      'Content-Type': 'application/json',
      Accept:         'application/json',
    },
    body: JSON.stringify({ prompt, width: 1024, height: 1024, seed: 42, steps: 4 }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    console.warn('[Tiziri] FLUX error:', res.status, errText.slice(0, 200))
    return null
  }

  const body = await res.json()
  console.log('[Tiziri] FLUX response keys:', Object.keys(body))

  const raw  =
    body.image ??
    body.data?.[0]?.b64_json ??
    body.artifacts?.[0]?.base64 ??
    null

  if (!raw) { console.warn('[Tiziri] FLUX: no image field in response', body); return null }
  return raw.includes(',') ? raw.split(',')[1] : raw
}

// Main export — returns enhanced photo object or null on failure
export async function enhanceProductImage(base64, mimeType) {
  if (!canEnhance()) {
    console.warn('[Tiziri] canEnhance() = false — check NVIDIA_KEY and GEMINI_KEY/.env')
    return null
  }

  try {
    const description = await describeImage(base64, mimeType)
    if (!description) { console.warn('[Tiziri] No description produced'); return null }

    const enhancedB64 = await generateWithFlux(description)
    if (!enhancedB64) return null

    return {
      dataUrl:  `data:image/png;base64,${enhancedB64}`,
      base64:   enhancedB64,
      mimeType: 'image/png',
    }
  } catch (e) {
    console.warn('[Tiziri] Image enhancement failed:', e.message)
    return null
  }
}
