import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'

const DATA_DIR = process.env.KAIVEL_DATA_DIR || path.join(process.cwd(), 'data')
const DB_FILE = path.join(DATA_DIR, 'db.json')
const SECRET_FILE = path.join(DATA_DIR, 'secret')
const COOKIE = 'kv_session'
const MAX_AGE = 60 * 60 * 24 * 30

export type User = { id: string; email: string; salt: string; hash: string; created_at: string }
export type Profile = { user_id: string; username: string; bio: string; avatar_url: string | null; updated_at: string }
export type Bookmark = { id: string; user_id: string; manga_id: string; title: string; cover: string; created_at: string }
export type HistoryRow = { user_id: string; manga_id: string; chapter_id: string; chapter_name: string; manga_title: string; manga_cover: string; read_at: string }
export type ChatMsg = { id: string; user_id: string; username: string; message: string; edited: boolean; created_at: string; updated_at: string }
export type DB = { users: User[]; profiles: Profile[]; bookmarks: Bookmark[]; history: HistoryRow[]; chat: ChatMsg[] }

const emptyDb = (): DB => ({ users: [], profiles: [], bookmarks: [], history: [], chat: [] })

// shortcut: read-modify-write tanpa lock; cukup untuk trafik kecil di 1 proses, ganti ke SQLite kalau ramai
export function readDb(): DB {
  try {
    return { ...emptyDb(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }
  } catch {
    return emptyDb()
  }
}

export function writeDb(db: DB) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${DB_FILE}.${crypto.randomUUID()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1))
  fs.renameSync(tmp, DB_FILE)
}

let cachedSecret = ''
function secret() {
  if (cachedSecret) return cachedSecret
  if (process.env.KAIVEL_SECRET) return (cachedSecret = process.env.KAIVEL_SECRET)
  try {
    cachedSecret = fs.readFileSync(SECRET_FILE, 'utf8').trim()
    if (cachedSecret) return cachedSecret
  } catch {}
  cachedSecret = crypto.randomBytes(32).toString('hex')
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(SECRET_FILE, cachedSecret, { mode: 0o600 })
  return cachedSecret
}

const sign = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('base64url')

export async function setSession(userId: string) {
  const payload = `${userId}.${Date.now() + MAX_AGE * 1000}`
  ;(await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function clearSession() {
  ;(await cookies()).delete(COOKIE)
}

export async function getSessionUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value
  const [uid, exp, sig] = (raw || '').split('.')
  if (!uid || !exp || !sig) return null
  const expected = sign(`${uid}.${exp}`)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  if (Number(exp) < Date.now()) return null
  return readDb().users.find(u => u.id === uid) || null
}

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') }
}

export function verifyPassword(password: string, salt: string, hash: string) {
  const a = Buffer.from(hashPassword(password, salt).hash, 'hex')
  const b = Buffer.from(hash, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export const publicUser = (u: User) => ({ id: u.id, email: u.email })
export const findProfile = (db: DB, userId: string) => db.profiles.find(p => p.user_id === userId) || null
