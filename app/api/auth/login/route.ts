import { NextRequest, NextResponse } from 'next/server'
import { readDb, verifyPassword, setSession, publicUser } from '@/lib/store'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({}))
  if (typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'Email atau password salah.' }, { status: 400 })
  }

  const user = readDb().users.find(u => u.email === email.trim().toLowerCase())
  if (!user || !verifyPassword(password, user.salt, user.hash)) {
    return NextResponse.json({ error: 'Email atau password salah.' }, { status: 401 })
  }

  await setSession(user.id)
  return NextResponse.json({ user: publicUser(user) })
}
