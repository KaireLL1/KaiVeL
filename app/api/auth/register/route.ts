import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { readDb, writeDb, hashPassword, setSession, publicUser } from '@/lib/store'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({}))
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return NextResponse.json({ error: 'Format email tidak valid.' }, { status: 400 })
  }
  if (typeof password !== 'string' || password.length < 6) {
    return NextResponse.json({ error: 'Password minimal 6 karakter.' }, { status: 400 })
  }

  const mail = email.trim().toLowerCase()
  const db = readDb()
  if (db.users.some(u => u.email === mail)) {
    return NextResponse.json({ error: 'Email ini sudah terdaftar. Silakan login atau gunakan email lain.' }, { status: 409 })
  }

  const now = new Date().toISOString()
  const user = { id: crypto.randomUUID(), email: mail, ...hashPassword(password), created_at: now }
  db.users.push(user)
  db.profiles.push({ user_id: user.id, username: mail.split('@')[0].slice(0, 20), bio: '', avatar_url: null, updated_at: now })
  writeDb(db)
  await setSession(user.id)
  return NextResponse.json({ user: publicUser(user) })
}
