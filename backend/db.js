import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))
const DB_PATH = join(__dir, 'data.json')

const EMPTY = { users: [], coop_profiles: [], client_profiles: [] }

function load() {
  if (!existsSync(DB_PATH)) return structuredClone(EMPTY)
  try { return JSON.parse(readFileSync(DB_PATH, 'utf8')) }
  catch { return structuredClone(EMPTY) }
}

function save(db) {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8')
}

function nextId(rows) {
  return rows.length === 0 ? 1 : Math.max(...rows.map(r => r.id)) + 1
}

// ── Users ─────────────────────────────────────────────────────────────────────
export function createUser({ email, passwordHash, type }) {
  const db = load()
  if (db.users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    throw new Error('EMAIL_TAKEN')
  const user = {
    id: nextId(db.users),
    email: email.toLowerCase().trim(),
    password: passwordHash,
    type,
    createdAt: new Date().toISOString(),
  }
  db.users.push(user)
  save(db)
  return user
}

export function findUserByEmail(email) {
  const db = load()
  return db.users.find(u => u.email === email.toLowerCase().trim()) ?? null
}

export function findUserById(id) {
  const db = load()
  return db.users.find(u => u.id === id) ?? null
}

// ── Coop profiles ─────────────────────────────────────────────────────────────
export function createCoopProfile({ userId, cooperativeName, representativeName, region, phone }) {
  const db = load()
  const profile = {
    id: nextId(db.coop_profiles),
    userId,
    cooperativeName: cooperativeName.trim(),
    representativeName: representativeName.trim(),
    region,
    phone: phone?.trim() ?? '',
    createdAt: new Date().toISOString(),
  }
  db.coop_profiles.push(profile)
  save(db)
  return profile
}

export function findCoopProfile(userId) {
  const db = load()
  return db.coop_profiles.find(p => p.userId === userId) ?? null
}

// ── Client profiles ───────────────────────────────────────────────────────────
export function createClientProfile({ userId, fullName, phone, city }) {
  const db = load()
  const profile = {
    id: nextId(db.client_profiles),
    userId,
    fullName: fullName.trim(),
    phone: phone?.trim() ?? '',
    city: city?.trim() ?? '',
    createdAt: new Date().toISOString(),
  }
  db.client_profiles.push(profile)
  save(db)
  return profile
}

export function findClientProfile(userId) {
  const db = load()
  return db.client_profiles.find(p => p.userId === userId) ?? null
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export function getAllUsers() {
  const db = load()
  return db.users.map(u => {
    const profile = u.type === 'coop'
      ? db.coop_profiles.find(p => p.userId === u.id)
      : db.client_profiles.find(p => p.userId === u.id)
    const { password: _, ...safe } = u
    return { ...safe, profile: profile ?? null }
  })
}
