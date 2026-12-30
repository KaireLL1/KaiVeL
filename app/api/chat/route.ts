import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { getSessionUser, readDb, writeDb, findProfile } from '@/lib/store'

export async function GET() {
  const db = readDb()
  const messages = db.chat.slice(-100)
  const profiles: Record<string, { username: string; avatar_url: string | null }> = {}
  for (const p of db.profiles) profiles[p.user_id] = { username: p.username, avatar_url: p.avatar_url }
  return NextResponse.json({ messages, profiles })
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Login dulu untuk ikut chat.' }, { status: 401 })

  const { message } = await req.json().catch(() => ({}))
  const text = typeof message === 'string' ? message.trim() : ''
  if (!text || text.length > 500) return NextResponse.json({ error: 'Pesan 1-500 karakter.' }, { status: 400 })

  const db = readDb()
  const now = new Date().toISOString()
  const msg = {
    id: crypto.randomUUID(),
    user_id: user.id,
    username: findProfile(db, user.id)?.username || user.email.split('@')[0],
    message: text,
    edited: false,
    created_at: now,
    updated_at: now,
  }
  db.chat.push(msg)
  if (db.chat.length > 5000) db.chat = db.chat.slice(-5000)
  writeDb(db)
  return NextResponse.json({ message: msg })
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const { id, message } = await req.json().catch(() => ({}))
  const text = typeof message === 'string' ? message.trim() : ''
  if (!id || !text || text.length > 500) return NextResponse.json({ error: 'Pesan 1-500 karakter.' }, { status: 400 })

  const db = readDb()
  const msg = db.chat.find(m => m.id === id && m.user_id === user.id)
  if (!msg) return NextResponse.json({ error: 'Pesan tidak ditemukan.' }, { status: 404 })
  msg.message = text
  msg.edited = true
  msg.updated_at = new Date().toISOString()
  writeDb(db)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')
  const db = readDb()
  const before = db.chat.length
  db.chat = db.chat.filter(m => !(m.id === id && m.user_id === user.id))
  if (db.chat.length !== before) writeDb(db)
  return NextResponse.json({ ok: true })
}
