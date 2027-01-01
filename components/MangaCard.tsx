'use client'

import Link from 'next/link'
import { useState } from 'react'

interface Props {
  manga_id: string
  title: string
  cover: string
  cover_portrait?: string
  status?: string
  country?: string
  score?: number
}

function countryBadge(country: string) {
  const m: Record<string, string> = { KR: 'Manhwa', CN: 'Manhua', JP: 'Manga' }
  return m[country?.toUpperCase()] || null
}

export default function MangaCard({ manga_id, title, cover, cover_portrait, status, country, score }: Props) {
  const [imgErr, setImgErr] = useState(false)
  const src = cover_portrait || cover
  const badge = country ? countryBadge(country) : null

  return (
    <Link href={`/manga/${manga_id}`} className="manga-card">
      <div className="manga-card-cover">
        {!imgErr && src ? (
          <img src={src} alt={title} onError={() => setImgErr(true)} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-3)', color: 'var(--gray-2)', fontSize: 28 }}>📖</div>
        )}
        <div className="manga-card-overlay" />
        {badge && <span className="manga-card-format">{badge}</span>}
        {score ? (
          <span className="manga-card-score">★ {score.toFixed(1)}</span>
        ) : null}
      </div>
      <div className="manga-card-info">
        <div className="manga-card-title">{title}</div>
        <div className="manga-card-meta">
          <span className={`manga-card-status${status === 'Completed' ? ' done' : ''}`}>
            <span className="manga-card-status-dot" />
            {status === 'Completed' ? 'Tamat' : 'Ongoing'}
          </span>
        </div>
      </div>
    </Link>
  )
}
