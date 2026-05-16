import { GoogleGenerativeAI } from '@google/generative-ai'

const KEY = import.meta.env.VITE_GEMINI_API_KEY
const PLACEHOLDER = 'YOUR_GEMINI_API_KEY_HERE'

let genAI = null
if (KEY && KEY !== PLACEHOLDER) {
  try {
    genAI = new GoogleGenerativeAI(KEY)
  } catch (e) {
    console.warn('[Tiziri] Gemini init failed:', e.message)
  }
}

// ── Prompt ──────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are the AI engine of Tiziri, a marketplace for Moroccan rural cooperatives.
A cooperative member has submitted a product photo and/or a voice note recorded in Moroccan Darija (دارجة).

Analyze both inputs and create a professional product listing for a mobile e-commerce platform.

Rules:
- Product name: concise, 2-5 words, in French
- Descriptions must highlight rural/artisanal Moroccan origin; warm, professional tone
- Suggested price in Moroccan Dirhams (DH) — reflect fair trade value
- If audio present, transcribe Darija into Arabic script; also provide French translation
- Category must be exactly one of: Miel, Argan, Herbes, Artisanat, Céréales, Cosmétique
- region must be exactly one of: Haut Atlas, Souss, Rif, Moyen Atlas, Marrakech, Draa

Return ONLY valid JSON — no markdown, no code blocks, no explanation outside the JSON:
{
  "productName": "string",
  "category": "string",
  "darijaTranscript": "string (Arabic script, empty string if no audio)",
  "darijaTranslation": "string (French translation, empty string if no audio)",
  "descriptionFR": "string (2-3 sentences)",
  "descriptionAR": "string (2-3 sentences, Modern Standard Arabic)",
  "descriptionEN": "string (2-3 sentences)",
  "suggestedPrice": 0,
  "priceUnit": "pot|kg|litre|pièce|sachet|flacon",
  "priceReasoning": "string (1 sentence in French)",
  "isOrganic": false,
  "region": "string"
}`

// ── Mock data (used when API key is absent) ──────────────────────────────────
export const MOCK_RESULT = {
  productName: 'Miel de Thym Sauvage',
  category: 'Miel',
  darijaTranscript: 'هذا عسل الزعتر البري، خالص من الجبل، كيلو واحد',
  darijaTranslation: 'C\'est du miel de thym sauvage, pur, de la montagne, un kilo',
  descriptionFR: 'Un miel d\'exception récolté à la main dans les ruchers sauvages des montagnes du Rif. Sa texture cristalline et son arôme herbacé intense témoignent d\'une qualité artisanale sans compromis, certifiée sans additifs.',
  descriptionAR: 'عسل استثنائي يُجمع يدويًا من خلايا النحل البرية في جبال الريف. قوامه الكريستالي وعطره العشبي المكثف يشهدان على جودة حرفية أصيلة، خالية من أي مواد مضافة.',
  descriptionEN: 'An exceptional honey hand-harvested from wild hives in the Rif mountains. Its crystalline texture and intense herbal aroma attest to uncompromising artisanal quality — certified additive-free.',
  suggestedPrice: 140,
  priceUnit: 'kg',
  priceReasoning: 'Prix aligné sur le marché du miel de montagne artisanal au Maroc, valorisant la rareté du thym sauvage et le mode de récolte traditionnel.',
  isOrganic: true,
  region: 'Rif',
}

// ── Core API call ─────────────────────────────────────────────────────────────
export async function analyzeProduct({ imageBase64, imageMimeType, audioBase64, audioMimeType }) {
  if (!genAI) {
    // Graceful mock: realistic delay so the animation plays
    await sleep(3400)
    return MOCK_RESULT
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

  const parts = [{ text: SYSTEM_PROMPT }]

  if (imageBase64 && imageMimeType) {
    parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } })
  }
  if (audioBase64 && audioMimeType) {
    // Strip data URL prefix if accidentally included
    const cleanAudio = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64
    parts.push({ inlineData: { mimeType: audioMimeType, data: cleanAudio } })
  }

  const result = await model.generateContent(parts)
  const raw = result.response.text()

  // Robust JSON extraction — handles occasional markdown fencing
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Réponse IA invalide — format JSON attendu')

  return JSON.parse(jsonMatch[0])
}

// ── Helpers ───────────────────────────────────────────────────────────────────
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = reader.result
      resolve(res.includes(',') ? res.split(',')[1] : res)
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export const hasRealKey = () => Boolean(KEY && KEY !== PLACEHOLDER)
