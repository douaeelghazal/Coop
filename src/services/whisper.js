const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const MODEL = 'openai/whisper-large-v3'
const MAX_WAIT_MS = 60_000

export const hasHFToken = () => Boolean(HF_TOKEN && HF_TOKEN !== 'YOUR_HF_TOKEN_HERE')

export async function transcribeWithWhisper(audioBlob) {
  if (!hasHFToken()) return null

  const deadline = Date.now() + MAX_WAIT_MS

  while (Date.now() < deadline) {
    try {
      const res = await fetch(
        `https://api-inference.huggingface.co/models/${MODEL}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${HF_TOKEN}`,
            'Content-Type': audioBlob.type || 'audio/webm',
          },
          body: audioBlob,
        }
      )

      // Model is loading — wait the estimated time then retry
      if (res.status === 503) {
        const body = await res.json().catch(() => ({}))
        const wait = Math.min((body.estimated_time ?? 20) * 1000, deadline - Date.now())
        if (wait > 0) await sleep(wait)
        continue
      }

      if (!res.ok) return null

      const data = await res.json()
      return data.text?.trim() || null
    } catch {
      return null
    }
  }

  return null
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
