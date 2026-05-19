import express from 'express'
import cors from 'cors'
import sharp from 'sharp'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { config } from 'dotenv'
import authRouter from './routes/auth.js'
import rateLimit from 'express-rate-limit'

const __dir = dirname(fileURLToPath(import.meta.url))
config({ path: join(__dir, '..', '.env') })

const GEMINI_KEY    = process.env.VITE_GEMINI_API_KEY
const HF_TOKEN      = process.env.VITE_HF_TOKEN
const STABILITY_KEY = process.env.VITE_STABILITY_API_KEY

const hasGemini    = Boolean(GEMINI_KEY    && GEMINI_KEY    !== 'YOUR_GEMINI_API_KEY_HERE')
const hasHF        = Boolean(HF_TOKEN      && HF_TOKEN      !== 'YOUR_HF_TOKEN_HERE')
const hasStability = Boolean(STABILITY_KEY && STABILITY_KEY !== 'YOUR_STABILITY_API_KEY_HERE')

let genAI = null
if (hasGemini) {
  try { genAI = new GoogleGenerativeAI(GEMINI_KEY) }
  catch (e) { console.warn('[backend] Gemini init failed:', e.message) }
}

// ── Stability AI config ───────────────────────────────────────────────────────
const STABILITY_BASE = 'https://api.stability.ai/v2beta'
const UPSCALE_MAX_PX = 1_048_576

const MARKETING_PROMPT =
  'ultra-premium product photography, pure white seamless background, ' +
  'professional three-point studio lighting, subtle soft shadow beneath product, ' +
  'razor-sharp details, luxury commercial advertisement, ' +
  'Leica lens rendering, 8K resolution, color-graded, ' +
  'hero shot, award-winning art direction'

const NEGATIVE_PROMPT =
  'blurry, noise, grain, artifacts, watermark, text, logo, ' +
  'ugly background, bad lighting, overexposed, underexposed'

// ── Gemini prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are the AI engine of SawtCoop, a marketplace for Moroccan rural cooperatives.
A cooperative member has submitted a product photo and/or a voice note recorded in Moroccan Darija (دارجة).

Analyze both inputs and create a professional product listing for a mobile e-commerce platform.

Rules:
- Product name: concise, 2-5 words, in French
- Descriptions must highlight rural/artisanal Moroccan origin; warm, professional tone
- Suggested price in Moroccan Dirhams (DH) — reflect fair trade value
- If audio present, transcribe Darija into Arabic script; also provide French translation
- region must be exactly one of: Haut Atlas, Souss, Rif, Moyen Atlas, Marrakech, Draa

Return ONLY valid JSON — no markdown, no code blocks, no explanation outside the JSON:
{
  "productName": "string (French name, 2-5 words)",
  "titreAR": "string (Arabic name, max 8 words)",
  "darijaTranscript": "string (Arabic script, empty string if no audio)",
  "darijaTranslation": "string (French translation, empty string if no audio)",
  "descriptionFR": "string (2-3 sentences, warm poetic tone)",
  "descriptionAR": "string (2-3 sentences, Modern Standard Arabic)",
  "descriptionEN": "string (2-3 sentences)",
  "pointsForts": ["selling point 1 in French", "selling point 2 in French", "selling point 3 in French"],
  "appelAction": "string (call to action in French, max 15 words)",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "suggestedPrice": 0,
  "priceUnit": "pot|kg|litre|pièce|sachet|flacon",
  "priceReasoning": "string (1 sentence in French)",
  "isOrganic": false,
  "region": "string"
}`

const MOCK_RESULT = {
  productName: 'Miel de Thym Sauvage',
  titreAR: 'عسل الزعتر البري',
  darijaTranscript: 'هذا عسل الزعتر البري، خالص من الجبل، كيلو واحد',
  darijaTranslation: "C'est du miel de thym sauvage, pur, de la montagne, un kilo",
  descriptionFR: "Un miel d'exception récolté à la main dans les ruchers sauvages des montagnes du Rif. Sa texture cristalline et son arôme herbacé intense témoignent d'une qualité artisanale sans compromis, certifiée sans additifs.",
  descriptionAR: 'عسل استثنائي يُجمع يدويًا من خلايا النحل البرية في جبال الريف. قوامه الكريستالي وعطره العشبي المكثف يشهدان على جودة حرفية أصيلة، خالية من أي مواد مضافة.',
  descriptionEN: "An exceptional honey hand-harvested from wild hives in the Rif mountains. Its crystalline texture and intense herbal aroma attest to uncompromising artisanal quality — certified additive-free.",
  pointsForts: [
    'Récolté à la main dans les ruchers sauvages du Rif',
    'Pur, sans additifs ni conservateurs, certifié naturel',
    'Soutient directement les femmes de la coopérative',
  ],
  appelAction: "Commandez maintenant et soutenez l'artisanat marocain authentique",
  hashtags: ['#mieldumaroc', '#artisanatmarocain', '#cooperativefemmes', '#produitsnaturels', '#maroc'],
  suggestedPrice: 140,
  priceUnit: 'kg',
  priceReasoning: 'Prix aligné sur le marché du miel de montagne artisanal au Maroc.',
  isOrganic: true,
  region: 'Rif',
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Helper: Clean base64 strings (remove data URL prefix, whitespace)
const cleanBase64 = (b64) => {
  if (!b64) return b64
  const cleaned = b64.includes(',') ? b64.split(',')[1] : b64
  return cleaned.replace(/\s/g, '')
}

// ── Stability AI helpers ──────────────────────────────────────────────────────

async function stabilityCall(endpoint, formData) {
  const res = await fetch(`${STABILITY_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${STABILITY_KEY}`,
      accept: 'image/*',
    },
    body: formData,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Stability ${res.status}: ${text.slice(0, 200)}`)
  }
  return Buffer.from(await res.arrayBuffer())
}

// Étape 1 : suppression du fond
async function removeBg(imageBuffer, mimeType) {
  const form = new FormData()
  form.append('image', new Blob([imageBuffer], { type: mimeType }), 'image.jpg')
  form.append('output_format', 'png')
  return stabilityCall('/stable-image/edit/remove-background', form)
}

// Étape 2 : enhancement SD3.5 image-to-image
async function enhanceSD3(noBgBuffer) {
  const form = new FormData()
  form.append('image', new Blob([noBgBuffer], { type: 'image/png' }), 'image.png')
  form.append('prompt', MARKETING_PROMPT)
  form.append('negative_prompt', NEGATIVE_PROMPT)
  form.append('mode', 'image-to-image')
  form.append('model', 'sd3.5-large')
  form.append('strength', '0.28')
  form.append('output_format', 'jpeg')
  return stabilityCall('/stable-image/generate/sd3', form)
}

// Étape 3 : ombre douce + fond premium (local — 0 crédit)
async function addShadowAndBackground(inputBuffer) {
  const { width: w, height: h } = await sharp(inputBuffer).metadata()
  const cw = Math.round(w * 1.4)
  const ch = Math.round(h * 1.3)
  const x  = Math.round((cw - w) / 2)
  const y  = Math.round((ch - h) / 2 - h * 0.04)

  const ox = x + Math.round(w * 0.12)
  const oy = y + h - Math.round(h * 0.02)
  const ow = Math.round(w * 0.76)
  const oh = Math.round(h * 0.055)
  const cx = ox + ow / 2
  const cy = oy + oh / 2

  // Ombre elliptique via SVG (blurée par sharp)
  let composites = []
  try {
    const shadowSvg = Buffer.from(
      `<svg width="${cw}" height="${ch}" xmlns="http://www.w3.org/2000/svg">` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${ow / 2}" ry="${oh / 2}" fill="rgba(0,0,0,0.24)"/>` +
      `</svg>`
    )
    const shadowPng = await sharp(shadowSvg).blur(20).png().toBuffer()
    composites.push({ input: shadowPng, top: 0, left: 0 })
  } catch {
    // SVG non supporté — ombre ignorée
  }

  composites.push({ input: inputBuffer, top: y, left: x })

  return sharp({
    create: { width: cw, height: ch, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
  })
    .composite(composites)
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 95 })
    .toBuffer()
}

// Étape 4 : color grading + vignette (local — 0 crédit)
async function applyColorGrading(inputBuffer) {
  const { width, height } = await sharp(inputBuffer).metadata()

  let vignetteComposite = []
  try {
    const vignetteSvg = Buffer.from(
      `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">` +
      `<defs><radialGradient id="v" cx="50%" cy="50%" r="70%">` +
      `<stop offset="0%" stop-color="black" stop-opacity="0"/>` +
      `<stop offset="100%" stop-color="black" stop-opacity="0.18"/>` +
      `</radialGradient></defs>` +
      `<rect width="${width}" height="${height}" fill="url(#v)"/>` +
      `</svg>`
    )
    const vignettePng = await sharp(vignetteSvg).png().toBuffer()
    vignetteComposite.push({ input: vignettePng, blend: 'over' })
  } catch {
    // SVG non supporté — vignette ignorée
  }

  return sharp(inputBuffer)
    .modulate({ brightness: 1.05, saturation: 1.2 })  // +5% luminosité, +20% saturation
    .linear(1.15, -(128 * 0.15))                       // +15% contraste (centré sur 128)
    .sharpen({ sigma: 0.8 })                           // +40% netteté approx.
    .composite(vignetteComposite)
    .jpeg({ quality: 97 })
    .toBuffer()
}

// Étape 5 : upscale 4K (avec resize automatique si > 1 048 576 px)
async function upscale4K(inputBuffer) {
  const { width, height } = await sharp(inputBuffer).metadata()
  const total = width * height

  let buf = inputBuffer
  if (total > UPSCALE_MAX_PX) {
    const ratio = Math.sqrt(UPSCALE_MAX_PX / total)
    const nw = Math.floor(width * ratio)
    const nh = Math.floor(height * ratio)
    console.log(`[backend] Resize ${width}×${height} → ${nw}×${nh} avant upscale`)
    buf = await sharp(inputBuffer).resize(nw, nh, { kernel: 'lanczos3' }).jpeg({ quality: 95 }).toBuffer()
  }

  const form = new FormData()
  form.append('image', new Blob([buf], { type: 'image/jpeg' }), 'image.jpg')
  form.append('output_format', 'jpeg')
  return stabilityCall('/stable-image/upscale/fast', form)
}

// ── App ───────────────────────────────────────────────────────────────────────
const app = express()
app.use(cors())
app.use(express.json({ limit: '50mb' }))

const aiLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes. Réessayez dans une minute.' },
  skip: () => process.env.NODE_ENV === 'test',
})

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
  skip: () => process.env.NODE_ENV === 'test',
})

app.use('/api/auth/login', authLimiter)
app.use('/api/auth/register', authLimiter)
app.use('/api/auth', authRouter)

// GET /api/status
app.get('/api/status', (_req, res) => {
  res.json({ gemini: hasGemini, hf: hasHF, stability: hasStability })
})

// POST /api/analyze — analyse produit avec Gemini
app.post('/api/analyze', aiLimiter, async (req, res) => {
  const { imageBase64, imageMimeType, audioBase64, audioMimeType } = req.body

  if (!imageBase64 && !audioBase64)
    return res.status(400).json({ error: 'Au moins une image ou un audio est requis.' })
  if (imageBase64 && typeof imageBase64 !== 'string')
    return res.status(400).json({ error: 'imageBase64 doit être une chaîne base64.' })
  if (audioBase64 && typeof audioBase64 !== 'string')
    return res.status(400).json({ error: 'audioBase64 doit être une chaîne base64.' })

  if (!genAI) {
    await sleep(3400)
    return res.json(MOCK_RESULT)
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' })
    const parts = [{ text: SYSTEM_PROMPT }]

    if (imageBase64 && imageMimeType)
      parts.push({ inlineData: { mimeType: imageMimeType, data: cleanBase64(imageBase64) } })
    if (audioBase64 && audioMimeType)
      parts.push({ inlineData: { mimeType: audioMimeType, data: cleanBase64(audioBase64) } })

    const result = await model.generateContent(parts)
    const raw = result.response.text()
    const match = raw.match(/\{[\s\S]*\}/)
    if (!match) return res.status(500).json({ error: 'Réponse IA invalide — format JSON attendu' })
    return res.json(JSON.parse(match[0]))
  } catch (e) {
    console.error('[backend] /api/analyze:', e.message)
    return res.status(500).json({ error: e.message })
  }
})

// POST /api/transcribe-darija — transcription Darija avec Gemini
app.post('/api/transcribe-darija', aiLimiter, async (req, res) => {
  const { audioBase64, audioMimeType } = req.body
  if (!audioBase64 || typeof audioBase64 !== 'string')
    return res.status(400).json({ error: 'audioBase64 est requis et doit être une chaîne base64.' })
  if (!genAI) return res.json({ text: null })

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' })
    const result = await model.generateContent([
      { text: "Transcris exactement ce que dit cette personne en Darija marocain (دارجة). Écris OBLIGATOIREMENT en caractères arabes (alphabet arabe), jamais en lettres latines. Les mots d'emprunt français ou anglais doivent être écrits phonétiquement en alphabet arabe. Réponds UNIQUEMENT avec la transcription en arabe, rien d'autre." },
      { inlineData: { mimeType: audioMimeType, data: cleanBase64(audioBase64) } },
    ])
    return res.json({ text: result.response.text().trim() || null })
  } catch (e) {
    console.warn('[backend] /api/transcribe-darija:', e.message)
    return res.json({ text: null })
  }
})

// POST /api/whisper — transcription audio via HuggingFace Whisper
app.post('/api/whisper', aiLimiter, async (req, res) => {
  const { audioBase64, mimeType } = req.body
  if (!audioBase64 || typeof audioBase64 !== 'string')
    return res.status(400).json({ error: 'audioBase64 est requis et doit être une chaîne base64.' })
  if (!hasHF) return res.json({ text: null })

  const bytes = Uint8Array.from(atob(cleanBase64(audioBase64)), (c) => c.charCodeAt(0))
  const deadline = Date.now() + 60_000

  while (Date.now() < deadline) {
    try {
      const hfRes = await fetch(
        'https://api-inference.huggingface.co/models/openai/whisper-large-v3',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${HF_TOKEN}`, 'Content-Type': mimeType || 'audio/webm' },
          body: bytes,
        }
      )
      if (hfRes.status === 503) {
        const body = await hfRes.json().catch(() => ({}))
        const wait = Math.min((body.estimated_time ?? 20) * 1000, deadline - Date.now())
        if (wait > 0) await sleep(wait)
        continue
      }
      if (!hfRes.ok) return res.json({ text: null })
      const data = await hfRes.json()
      return res.json({ text: data.text?.trim() || null })
    } catch {
      return res.json({ text: null })
    }
  }
  return res.json({ text: null })
})

// POST /api/enhance-image — pipeline Stability AI 5 étapes
app.post('/api/enhance-image', aiLimiter, async (req, res) => {
  const { base64, mimeType } = req.body
  if (!base64 || typeof base64 !== 'string')
    return res.status(400).json({ error: 'base64 est requis et doit être une chaîne.' })
  if (!mimeType || typeof mimeType !== 'string')
    return res.status(400).json({ error: 'mimeType est requis.' })
  if (!hasStability) return res.json(null)

  try {
    const inputBuffer = Buffer.from(cleanBase64(base64), 'base64')

    // Étape 1 : suppression fond
    console.log('[backend] enhance step 1/5 — remove-background')
    const noBgBuffer = await removeBg(inputBuffer, mimeType)
    await sleep(1000)

    // Étape 2 : SD3.5 enhancement
    console.log('[backend] enhance step 2/5 — SD3.5 image-to-image')
    const enhancedBuffer = await enhanceSD3(noBgBuffer)
    await sleep(1000)

    // Étape 3 : ombre + fond premium (local)
    console.log('[backend] enhance step 3/5 — shadow + background (local)')
    const shadowBuffer = await addShadowAndBackground(enhancedBuffer)

    // Étape 4 : color grading + vignette (local)
    console.log('[backend] enhance step 4/5 — color grading (local)')
    const gradedBuffer = await applyColorGrading(shadowBuffer)

    // Étape 5 : upscale 4K
    console.log('[backend] enhance step 5/5 — upscale 4K')
    let finalBuffer
    try {
      finalBuffer = await upscale4K(gradedBuffer)
    } catch (e) {
      console.warn('[backend] upscale failed, using graded image:', e.message)
      finalBuffer = gradedBuffer
    }

    const finalB64 = finalBuffer.toString('base64')
    return res.json({
      dataUrl: `data:image/jpeg;base64,${finalB64}`,
      base64: finalB64,
      mimeType: 'image/jpeg',
    })
  } catch (e) {
    console.warn('[backend] /api/enhance-image:', e.message)
    return res.json(null)
  }
})

// ── Démarrage ─────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🌿 SawtCoop backend  →  http://localhost:${PORT}`)
    console.log(`   Gemini    : ${hasGemini    ? '✓' : '✗ (mode démo)'}`)
    console.log(`   HF Whisper: ${hasHF        ? '✓' : '✗'}`)
    console.log(`   Stability : ${hasStability ? '✓' : '✗'}\n`)
  })
}

export default app
