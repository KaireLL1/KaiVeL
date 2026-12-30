export type Me = {
  user: { id: string; email: string } | null
  profile: { username: string | null; bio: string | null; avatar_url: string | null } | null
}

export async function fetchMe(): Promise<Me> {
  try {
    const r = await fetch('/api/auth/me', { cache: 'no-store' })
    if (r.ok) return await r.json()
  } catch {}
  return { user: null, profile: null }
}

export function notifyAuthChange() {
  window.dispatchEvent(new Event('kv-auth-change'))
}
