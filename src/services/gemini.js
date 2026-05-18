// ── Cache statut backend ──────────────────────────────────────────────────────
let _status = { gemini: false, hf: false, nvidia: false }

export async function initStatus() {
  try {
    const res = await fetch('/api/status')
    _status = await res.json()
  } catch {
    // backend non démarré — toutes les features désactivées
  }
}

export const hasRealKey     = () => _status.gemini
export const hasHFToken     = () => _status.hf
export const hasStabilityKey = () => _status.stability

// ── Mock data (retourné par le backend quand pas de clé Gemini) ───────────────
export const MOCK_RESULT = {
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
  priceReasoning: 'Prix aligné sur le marché du miel de montagne artisanal au Maroc, valorisant la rareté du thym sauvage et le mode de récolte traditionnel.',
  isOrganic: true,
  region: 'Rif',
}

// ── Appels backend ────────────────────────────────────────────────────────────
export async function transcribeDarija(audioBase64, audioMimeType) {
  try {
    const res = await fetch('/api/transcribe-darija', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64: cleanBase64(audioBase64), audioMimeType }),
    })
    if (!res.ok) return null
    const { text } = await res.json()
    return text || null
  } catch {
    return null
  }
}

// Clean base64: remove data URL prefix, trim whitespace
function cleanBase64(b64) {
  if (!b64) return b64
  // Remove data URL prefix if present
  const cleaned = b64.includes(',') ? b64.split(',')[1] : b64
  // Remove all whitespace and newlines
  return cleaned.replace(/\s/g, '')
}

export async function analyzeProduct({ imageBase64, imageMimeType, audioBase64, audioMimeType }) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: cleanBase64(imageBase64),
      imageMimeType,
      audioBase64: cleanBase64(audioBase64),
      audioMimeType,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur serveur' }))
    throw new Error(err.error || 'Erreur serveur')
  }
  return res.json()
}

// ── Utilitaires ───────────────────────────────────────────────────────────────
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
