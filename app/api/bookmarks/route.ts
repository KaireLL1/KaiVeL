import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { getSessionUser, readDb, writeDb } from '@/lib/store'

export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  const mangaId = req.nextUrl.searchParams.get('manga_id')

  if (!user) return NextResponse.json({ bookmarked: null, bookmarks: [] })

  const list = readDb()
    .bookmarks.filter(b => b.user_id === user.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  if (mangaId) return NextResponse.json({ bookmarked: list.some(b => b.manga_id === mangaId) })
  return NextResponse.json({ bookmarks: list })
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const { manga_id, title, cover } = await req.json().catch(() => ({}))
  if (typeof manga_id !== 'string' || !manga_id) {
    return NextResponse.json({ error: 'manga_id wajib.' }, { status: 400 })
  }

  const db = readDb()
  if (!db.bookmarks.some(b => b.user_id === user.id && b.manga_id === manga_id)) {
    db.bookmarks.push({
      id: crypto.randomUUID(),
      user_id: user.id,
      manga_id,
      title: String(title || ''),
      cover: String(cover || ''),
      created_at: new Date().toISOString(),
    })
    writeDb(db)
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const mangaId = req.nextUrl.searchParams.get('manga_id')
  if (!mangaId) return NextResponse.json({ error: 'manga_id wajib.' }, { status: 400 })

  const db = readDb()
  const before = db.bookmarks.length
  db.bookmarks = db.bookmarks.filter(b => !(b.user_id === user.id && b.manga_id === mangaId))
  if (db.bookmarks.length !== before) writeDb(db)
  return NextResponse.json({ ok: true })
}
