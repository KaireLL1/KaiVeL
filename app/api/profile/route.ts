import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser, readDb, writeDb } from '@/lib/store'

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Belum login.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const { username, bio, avatar_url } = body

  if (username !== undefined) {
    if (typeof username !== 'string' || username.length < 3 || username.length > 20 || !/^[a-zA-Z0-9_]+$/.test(username)) {
      return NextResponse.json({ error: 'Username harus 3-20 karakter: huruf, angka, underscore.' }, { status: 400 })
    }
  }
  if (bio !== undefined && (typeof bio !== 'string' || bio.length > 120)) {
    return NextResponse.json({ error: 'Bio maksimal 120 karakter.' }, { status: 400 })
  }
  if (avatar_url !== undefined) {
    // avatar disimpan sebagai data URL hasil resize di client (~20-60KB)
    if (avatar_url !== null && (typeof avatar_url !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(avatar_url) || avatar_url.length > 400_000)) {
      return NextResponse.json({ error: 'Format avatar tidak valid.' }, { status: 400 })
    }
  }

  const db = readDb()
  const now = new Date().toISOString()
  let profile = db.profiles.find(p => p.user_id === user.id)
  if (!profile) {
    profile = { user_id: user.id, username: user.email.split('@')[0].slice(0, 20), bio: '', avatar_url: null, updated_at: now }
    db.profiles.push(profile)
  }
  if (username !== undefined) profile.username = username
  if (bio !== undefined) profile.bio = bio
  if (avatar_url !== undefined) profile.avatar_url = avatar_url
  profile.updated_at = now
  writeDb(db)

  return NextResponse.json({ profile })
}
