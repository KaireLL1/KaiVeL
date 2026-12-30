import { NextResponse } from 'next/server'
import { getSessionUser, readDb, findProfile, publicUser } from '@/lib/store'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ user: null, profile: null })

  const p = findProfile(readDb(), user.id)
  return NextResponse.json({
    user: publicUser(user),
    profile: p ? { username: p.username, bio: p.bio, avatar_url: p.avatar_url } : null,
  })
}
