import { describe, it, expect, vi } from 'vitest'
import request from 'supertest'

vi.mock('../db.js')

import app from '../server.js'

// ── /api/analyze ──────────────────────────────────────────────────────────────

describe('POST /api/analyze', () => {
  it('returns 400 when neither image nor audio is provided', async () => {
    const res = await request(app).post('/api/analyze').send({})
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 when imageBase64 is not a string', async () => {
    const res = await request(app).post('/api/analyze').send({
      imageBase64: 12345,
      imageMimeType: 'image/jpeg',
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 when audioBase64 is not a string', async () => {
    const res = await request(app).post('/api/analyze').send({
      audioBase64: { data: 'hello' },
      audioMimeType: 'audio/webm',
    })
    expect(res.status).toBe(400)
  })
})

// ── /api/transcribe-darija ────────────────────────────────────────────────────

describe('POST /api/transcribe-darija', () => {
  it('returns 400 when audioBase64 is missing', async () => {
    const res = await request(app).post('/api/transcribe-darija').send({})
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 when audioBase64 is not a string', async () => {
    const res = await request(app).post('/api/transcribe-darija').send({ audioBase64: 123 })
    expect(res.status).toBe(400)
  })
})

// ── /api/whisper ──────────────────────────────────────────────────────────────

describe('POST /api/whisper', () => {
  it('returns 400 when audioBase64 is missing', async () => {
    const res = await request(app).post('/api/whisper').send({})
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 when audioBase64 is not a string', async () => {
    const res = await request(app).post('/api/whisper').send({ audioBase64: 123 })
    expect(res.status).toBe(400)
  })
})

// ── /api/enhance-image ────────────────────────────────────────────────────────

describe('POST /api/enhance-image', () => {
  it('returns 400 when base64 is missing', async () => {
    const res = await request(app).post('/api/enhance-image').send({ mimeType: 'image/jpeg' })
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 when mimeType is missing', async () => {
    const res = await request(app).post('/api/enhance-image').send({ base64: 'abc123data' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when base64 is not a string', async () => {
    const res = await request(app).post('/api/enhance-image').send({
      base64: 99999,
      mimeType: 'image/jpeg',
    })
    expect(res.status).toBe(400)
  })
})
