'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import MangaGrid from '@/components/MangaGrid'

function toStatus(code: number) {
  if (code === 1) return 'Ongoing'
  if (code === 2) return 'Completed'
  return 'Unknown'
}

function mapManga(item: any) {
  return {
    manga_id: item.manga_id,
    title: item.title,
    cover: item.cover_image_url || item.cover_portrait_url || '',
    cover_portrait: item.cover_portrait_url || item.cover_image_url || '',
    status: toStatus(item.status),
    score: item.score,
    country: item.country_id,
  }
}

const TYPES = [
  { label: 'Semua', value: '' },
  { label: 'Manhwa', value: 'manhwa' },
  { label: 'Manhua', value: 'manhua' },
  { label: 'Manga', value: 'manga' },
]

const SORTS = [
  { label: 'Populer', value: 'popular' },
  { label: 'Terbaru', value: 'latest' },
]

function ExploreContent() {
  const params = useSearchParams()
  const router = useRouter()

  const initType = params.get('type') || ''
  const initSort = params.get('sort') || 'popular'
  const initPage = parseInt(params.get('page') || '1')

  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState(initType)
  const [sort, setSort] = useState(initSort)
  const [page, setPage] = useState(initPage)
  const [hasNext, setHasNext] = useState(false)
  const [totalRecord, setTotalRecord] = useState(0)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const sp = new URLSearchParams()
        sp.set('page', String(page))
        sp.set('sort', sort)
        if (type) sp.set('type', type)

        const res = await fetch(`/api/manga/explore?${sp}`)
        const json = await res.json()
        setItems((json.data || []).map(mapManga))
        setHasNext(json.has_next_page ?? false)
        setTotalRecord(json.total_record ?? 0)
      } catch { setItems([]) }
      setLoading(false)
    }
    load()
  }, [type, sort, page])

  function changeType(v: string) { setType(v); setPage(1) }
  function changeSort(v: string) { setSort(v); setPage(1) }

  return (
    <div className="fade-in">
      <div className="container">
        <div className="page-head">
          <h1 className="page-title">Explore</h1>
          <p className="page-subtitle">
            {totalRecord > 0 ? `${totalRecord.toLocaleString('id-ID')} judul tersedia` : 'Jelajahi semua judul'}
          </p>

          {/* Sort */}
          <div className="filter-group">
            <div className="filter-label">Urutkan</div>
            <div className="filter-bar">
              {SORTS.map((s) => (
                <button key={s.value} className={`filter-chip ${sort === s.value ? 'active' : ''}`} onClick={() => changeSort(s.value)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Type filter */}
          <div className="filter-group">
            <div className="filter-label">Tipe</div>
            <div className="filter-bar">
              {TYPES.map((t) => (
                <button key={t.value} className={`filter-chip ${type === t.value ? 'active' : ''}`} onClick={() => changeType(t.value)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="manga-grid">
            {Array(24).fill(0).map((_, i) => (
              <div key={i}>
                <div className="skeleton" style={{ aspectRatio: '2/3', borderRadius: 'var(--r-md)', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 12, width: '50%' }} />
              </div>
            ))}
          </div>
        ) : (
          <MangaGrid items={items} />
        )}

        {/* Pagination */}
        {!loading && (
          <div className="pagination-bar">
            <button
              className="btn btn-ghost"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >← Sebelumnya</button>
            <div className="pagination-page">Halaman {page}</div>
            <button
              className="btn btn-ghost"
              disabled={!hasNext}
              onClick={() => setPage(p => p + 1)}
            >Berikutnya →</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="container" style={{ paddingTop: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Memuat...</div>}>
      <ExploreContent />
    </Suspense>
  )
}
