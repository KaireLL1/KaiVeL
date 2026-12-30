'use client'

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ padding: '80px 20px', textAlign: 'center' }}>
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Terjadi kesalahan</div>
      <div style={{ fontSize: 13, color: 'var(--gray-2)', marginBottom: 20 }}>
        Halaman gagal dimuat. Coba muat ulang.
      </div>
      <button className="btn btn-primary" onClick={reset}>Coba Lagi</button>
    </div>
  )
}
