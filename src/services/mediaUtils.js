export function cleanBase64(b64) {
  if (!b64) return b64
  const cleaned = b64.includes(',') ? b64.split(',')[1] : b64
  return cleaned.replace(/\s/g, '')
}
