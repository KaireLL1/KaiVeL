'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { notifyAuthChange } from '@/lib/auth-client'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!email.includes('@')) { setError('Format email tidak valid.'); return }
    if (password !== confirm) { setError('Password tidak cocok.'); return }
    if (password.length < 6) { setError('Password minimal 6 karakter.'); return }

    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).catch(() => null)
    setLoading(false)

    if (!res?.ok) {
      const msg = await res?.json().catch(() => null)
      setError(msg?.error || 'Pendaftaran gagal. Coba lagi.')
      return
    }

    notifyAuthChange()
    router.push('/')
    router.refresh()
  }

  return (
    <div className="auth-page">
      <div className="auth-card fade-in">
        <div className="auth-logo">
          <div className="auth-logo-text">Kai<span>Vel</span></div>
          <div style={{ fontSize: 12, color: 'var(--gray-2)', marginTop: 4 }}>Platform Baca Manga</div>
        </div>

        <h1 className="auth-title">Daftar Gratis</h1>
        <p className="auth-subtitle">Buat akun dan mulai bookmark manga favoritmu.</p>

        {error && (
          <div className="alert alert-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input id="email" type="email" className="form-input" placeholder="kamu@email.com"
              value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input id="password" type="password" className="form-input" placeholder="Min. 6 karakter"
              value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="confirm">Konfirmasi Password</label>
            <input id="confirm" type="password" className="form-input" placeholder="Ulangi password"
              value={confirm} onChange={e => setConfirm(e.target.value)} required />
            {confirm && password !== confirm && (
              <div className="form-error">Password tidak cocok</div>
            )}
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '11px', marginTop: 8 }}
            disabled={loading || (confirm.length > 0 && password !== confirm)}
          >
            {loading ? (
              <>
                <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.6s linear infinite' }} />
                Memproses...
              </>
            ) : 'Daftar Sekarang'}
          </button>
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        </form>

        <div className="auth-divider">— atau —</div>
        <p className="auth-link">Sudah punya akun? <Link href="/auth/login">Masuk</Link></p>
      </div>
    </div>
  )
}