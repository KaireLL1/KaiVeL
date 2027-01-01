'use client'

import { useState } from 'react'

export default function Synopsis({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = text.length > 180

  return (
    <div className="detail-desc-wrap">
      <p className={`detail-desc${expanded || !isLong ? ' expanded' : ''}`}>{text}</p>
      {isLong && (
        <button
          type="button"
          className="detail-desc-toggle"
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
        >
          {expanded ? 'Tutup' : 'Baca selengkapnya'}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
            <path d="M6 9l6 6 6-6"/>
          </svg>
        </button>
      )}
    </div>
  )
}
