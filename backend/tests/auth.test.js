import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'

// Mock db before importing server (Vitest hoists vi.mock automatically)
vi.mock('../db.js')

import app from '../server.js'
import * as db from '../db.js'

beforeEach(() => vi.clearAllMocks())

// ── POST /api/auth/register/coop ──────────────────────────────────────────────

describe('POST /api/auth/register/coop', () => {
  it('creates a cooperative account and returns a token', async () => {
    db.createUser.mockReturnValue({ id: 1, email: 'coop@test.ma', type: 'coop', createdAt: '' })
    db.findCoopProfile.mockReturnValue({
      userId: 1, cooperativeName: 'Test Coop',
      representativeName: 'Ali', region: 'Rif', phone: '',
    })

    const res = await request(app).post('/api/auth/register/coop').send({
      email: 'coop@test.ma',
      password: 'pass1234',
      cooperativeName: 'Test Coop',
      representativeName: 'Ali',
      region: 'Rif',
    })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('token')
    expect(res.body.user.type).toBe('coop')
  })

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app).post('/api/auth/register/coop').send({
      email: 'coop@test.ma',
      password: 'pass1234',
      // missing cooperativeName, representativeName, region
    })
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 for a password shorter than 6 characters', async () => {
    const res = await request(app).post('/api/auth/register/coop').send({
      email: 'coop@test.ma', password: 'abc',
      cooperativeName: 'Test', representativeName: 'Ali', region: 'Rif',
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 for an invalid region', async () => {
    const res = await request(app).post('/api/auth/register/coop').send({
      email: 'coop@test.ma', password: 'pass1234',
      cooperativeName: 'Test', representativeName: 'Ali', region: 'Paris',
    })
    expect(res.status).toBe(400)
  })

  it('returns 409 when the email is already taken', async () => {
    db.createUser.mockImplementation(() => { throw new Error('EMAIL_TAKEN') })

    const res = await request(app).post('/api/auth/register/coop').send({
      email: 'taken@test.ma', password: 'pass1234',
      cooperativeName: 'Test', representativeName: 'Ali', region: 'Rif',
    })
    expect(res.status).toBe(409)
  })
})

// ── POST /api/auth/register/client ────────────────────────────────────────────

describe('POST /api/auth/register/client', () => {
  it('creates a client account and returns a token', async () => {
    db.createUser.mockReturnValue({ id: 2, email: 'client@test.ma', type: 'client', createdAt: '' })
    db.findClientProfile.mockReturnValue({ userId: 2, fullName: 'Fatima Z', phone: '', city: 'Rabat' })

    const res = await request(app).post('/api/auth/register/client').send({
      email: 'client@test.ma',
      password: 'pass1234',
      fullName: 'Fatima Z',
      city: 'Rabat',
    })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('token')
    expect(res.body.user.type).toBe('client')
  })

  it('returns 400 when fullName is missing', async () => {
    const res = await request(app).post('/api/auth/register/client').send({
      email: 'client@test.ma', password: 'pass1234',
    })
    expect(res.status).toBe(400)
  })
})

// ── POST /api/auth/login ──────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  it('returns a token for valid user credentials', async () => {
    const hash = bcrypt.hashSync('userpass', 4) // cost 4 is fast in tests
    db.findUserByEmail.mockReturnValue({ id: 1, email: 'user@test.ma', password: hash, type: 'coop' })
    db.findCoopProfile.mockReturnValue({ userId: 1, cooperativeName: 'Test', representativeName: 'Ali', region: 'Rif' })

    const res = await request(app).post('/api/auth/login').send({
      email: 'user@test.ma', password: 'userpass',
    })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('token')
  })

  it('returns an admin token for valid admin credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: process.env.ADMIN_EMAIL,
      password: 'TestAdmin123!',
    })

    expect(res.status).toBe(200)
    expect(res.body.user.type).toBe('admin')
  })

  it('returns 401 for a wrong password', async () => {
    const hash = bcrypt.hashSync('correctpass', 4)
    db.findUserByEmail.mockReturnValue({ id: 1, email: 'user@test.ma', password: hash, type: 'coop' })

    const res = await request(app).post('/api/auth/login').send({
      email: 'user@test.ma', password: 'wrongpass',
    })
    expect(res.status).toBe(401)
  })

  it('returns 401 for an unknown email', async () => {
    db.findUserByEmail.mockReturnValue(null)

    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.ma', password: 'any',
    })
    expect(res.status).toBe(401)
  })

  it('returns 400 when password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'user@test.ma' })
    expect(res.status).toBe(400)
  })
})

// ── GET /api/auth/me ──────────────────────────────────────────────────────────

describe('GET /api/auth/me', () => {
  it('returns the user profile for a valid token', async () => {
    const { default: jwt } = await import('jsonwebtoken')
    const token = jwt.sign({ sub: 1, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' })
    db.findUserById.mockReturnValue({ id: 1, email: 'user@test.ma', type: 'coop' })
    db.findCoopProfile.mockReturnValue({ userId: 1, cooperativeName: 'Test', representativeName: 'Ali', region: 'Rif' })

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.user).toHaveProperty('email', 'user@test.ma')
  })

  it('returns 401 when no token is provided', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('returns 401 for an expired token', async () => {
    const { default: jwt } = await import('jsonwebtoken')
    const token = jwt.sign({ sub: 1, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '-1s' })

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
  })
})
