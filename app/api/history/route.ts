import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser, readDb, writeDb } from '@/lib/store'

export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  if (typeof body.manga_id !== 'string' || typeof body.chapter_id !== 'string' || !body.manga_id || !body.chapter_id) {
    return NextResponse.json({ error: 'manga_id dan chapter_id wajib.' }, { status: 400 })
  }

  const db = readDb()
  const row = {
    user_id: user.id,
    manga_id: body.manga_id,
    chapter_id: body.chapter_id,
    chapter_name: String(body.chapter_name || ''),
    manga_title: String(body.manga_title || ''),
    manga_cover: String(body.manga_cover || ''),
    read_at: new Date().toISOString(),
  }
  // 1 baris per (user, manga): baca chapter baru = update baris yang sama
  const idx = db.history.findIndex(h => h.user_id === user.id && h.manga_id === row.manga_id)
  if (idx >= 0) db.history[idx] = row
  else db.history.push(row)
  writeDb(db)

  return NextResponse.json({ ok: true })
}
