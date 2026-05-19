import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  createUser, findUserByEmail, findUserById,
  createCoopProfile, findCoopProfile,
  createClientProfile, findClientProfile,
  getAllUsers,
} from '../db.js'

const router = Router()

if (!process.env.JWT_SECRET) {
  console.error('[auth] FATAL: JWT_SECRET environment variable is not set.')
  process.exit(1)
}
const JWT_SECRET = process.env.JWT_SECRET
const REGIONS = ['Haut Atlas', 'Souss', 'Rif', 'Moyen Atlas', 'Marrakech', 'Draa']

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@sawtcoop.ma').toLowerCase()
// Hash admin password at startup so login uses timing-safe bcrypt.compare
const ADMIN_HASH = process.env.ADMIN_PASSWORD ? bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10) : null

function makeToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' })
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Token manquant.' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Accès refusé.' })
    next()
  } catch {
    return res.status(401).json({ error: 'Token invalide ou expiré.' })
  }
}

function buildProfile(user) {
  if (user.type === 'coop') {
    const p = findCoopProfile(user.id)
    return { ...p, email: user.email, type: user.type, id: user.id }
  }
  const p = findClientProfile(user.id)
  return { ...p, email: user.email, type: user.type, id: user.id }
}

// ── POST /api/auth/register/coop ──────────────────────────────────────────────
router.post('/register/coop', async (req, res) => {
  const { email, password, cooperativeName, representativeName, region, phone } = req.body

  if (!email || !password || !cooperativeName || !representativeName || !region)
    return res.status(400).json({ error: 'Tous les champs obligatoires sont requis.' })
  if (password.length < 6)
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' })
  if (!REGIONS.includes(region))
    return res.status(400).json({ error: 'Région invalide.' })

  try {
    const passwordHash = await bcrypt.hash(password, 10)
    const user = createUser({ email, passwordHash, type: 'coop' })
    const profile = createCoopProfile({ userId: user.id, cooperativeName, representativeName, region, phone })
    const token = makeToken({ sub: user.id, role: 'user' })
    return res.status(201).json({ token, user: buildProfile(user) })
  } catch (e) {
    if (e.message === 'EMAIL_TAKEN')
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' })
    console.error('[auth] register/coop:', e.message)
    return res.status(500).json({ error: 'Erreur serveur.' })
  }
})

// ── POST /api/auth/register/client ────────────────────────────────────────────
router.post('/register/client', async (req, res) => {
  const { email, password, fullName, phone, city } = req.body

  if (!email || !password || !fullName)
    return res.status(400).json({ error: 'Tous les champs obligatoires sont requis.' })
  if (password.length < 6)
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' })

  try {
    const passwordHash = await bcrypt.hash(password, 10)
    const user = createUser({ email, passwordHash, type: 'client' })
    createClientProfile({ userId: user.id, fullName, phone, city })
    const token = makeToken({ sub: user.id, role: 'user' })
    return res.status(201).json({ token, user: buildProfile(user) })
  } catch (e) {
    if (e.message === 'EMAIL_TAKEN')
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' })
    console.error('[auth] register/client:', e.message)
    return res.status(500).json({ error: 'Erreur serveur.' })
  }
})

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password)
    return res.status(400).json({ error: 'Email et mot de passe requis.' })

  // Admin login — checked first, before DB lookup
  if (email === ADMIN_EMAIL && ADMIN_HASH) {
    const isValid = await bcrypt.compare(password, ADMIN_HASH)
    if (!isValid) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' })
    const token = makeToken({ sub: 'admin', role: 'admin' })
    return res.json({ token, user: { id: 'admin', email: ADMIN_EMAIL, type: 'admin' } })
  }

  // Regular user login
  const user = findUserByEmail(email)
  if (!user)
    return res.status(401).json({ error: 'Email ou mot de passe incorrect.' })

  const isValid = await bcrypt.compare(password, user.password)
  if (!isValid)
    return res.status(401).json({ error: 'Email ou mot de passe incorrect.' })

  const token = makeToken({ sub: user.id, role: 'user' })
  return res.json({ token, user: buildProfile(user) })
})

// ── GET /api/auth/me (requires Authorization: Bearer <token>) ─────────────────
router.get('/me', (req, res) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Token manquant.' })

  try {
    const payload = jwt.verify(token, JWT_SECRET)
    if (payload.role === 'admin')
      return res.json({ user: { id: 'admin', email: ADMIN_EMAIL, type: 'admin' } })
    const user = findUserById(payload.sub)
    if (!user) return res.status(401).json({ error: 'Utilisateur introuvable.' })
    return res.json({ user: buildProfile(user) })
  } catch {
    return res.status(401).json({ error: 'Token invalide ou expiré.' })
  }
})

// ── GET /api/admin/users — all users with profiles (admin only) ───────────────
router.get('/admin/users', requireAdmin, (_req, res) => {
  try {
    const users = getAllUsers()
    return res.json({ users })
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
})

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
router.get('/admin/stats', requireAdmin, (_req, res) => {
  try {
    const users = getAllUsers()
    const coops   = users.filter(u => u.type === 'coop')
    const clients = users.filter(u => u.type === 'client')
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString()
    return res.json({
      total: users.length,
      coops: coops.length,
      clients: clients.length,
      newThisWeek: users.filter(u => u.createdAt >= weekAgo).length,
      byRegion: coops.reduce((acc, u) => {
        const r = u.profile?.region || 'Inconnu'
        acc[r] = (acc[r] || 0) + 1
        return acc
      }, {}),
    })
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
})

export default router
