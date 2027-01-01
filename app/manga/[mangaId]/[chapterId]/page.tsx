'use client'

import { useState, useEffect, use, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Page { page: number; url: string }

export default function ReaderPage({ params }: { params: Promise<{ mangaId: string; chapterId: string }> }) {
  const { mangaId, chapterId } = use(params)
  const router = useRouter()

  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [chapters, setChapters] = useState<any[]>([])
  const [curIdx, setCurIdx] = useState(-1)
  const [chapterName, setChapterName] = useState('')
  const [readProgress, setReadProgress] = useState(0)
  const [showChapterList, setShowChapterList] = useState(false)
  // Bars (topbar + floating bottombar) visibility — hidden by default,
  // muncul saat panel diketuk sekali, hilang lagi saat scroll
  const [barsVisible, setBarsVisible] = useState(false)
  // Auto scroll: kecepatan dalam px/detik, bisa diatur user & disimpan
  const [autoScroll, setAutoScroll] = useState(false)
  const [autoSpeed, setAutoSpeed] = useState(80)
  const [showAutoPanel, setShowAutoPanel] = useState(false)
  // Auto next chapter: hitung mundur 3 detik saat sudah di akhir panel
  const [autoNextIn, setAutoNextIn] = useState<number | null>(null)
  const autoNextCancelled = useRef(false)
  const autoSpeedRef = useRef(80)
  const lastScrollY = useRef(0)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chapterListRef = useRef<HTMLDivElement>(null)

  // Hide global Navbar on reader page
  useEffect(() => {
    document.body.classList.add('reader-mode')
    return () => document.body.classList.remove('reader-mode')
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [pagesRes, chaptersRes] = await Promise.all([
          fetch(`/api/manga/chapter/${chapterId}`),
          fetch(`/api/manga/${mangaId}/chapters`),
        ])
        const pagesJson = await pagesRes.json()
        const chapJson = await chaptersRes.json()
        setPages(pagesJson.pages || [])
        setChapterName(pagesJson.chapter_name || '')
        const chs = chapJson.chapters || []
        setChapters(chs)
        const idx = chs.findIndex((c: any) => c.chapter_id === chapterId)
        setCurIdx(idx)
        const chName = chs[idx]?.name || pagesJson.chapter_name || ''

        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          // Tabel reading_history: kolomnya cuma user_id, manga_id, chapter_id, chapter_name, read_at
          // (judul/cover manga diambil HistoryGrid dari /api/manga/{id}) dan unique-nya 3 kolom.
          const { error } = await supabase.from('reading_history').upsert({
            user_id: user.id, manga_id: mangaId, chapter_id: chapterId,
            chapter_name: chName || '',
            read_at: new Date().toISOString(),
          }, { onConflict: 'user_id,manga_id,chapter_id' })
          if (error) console.error('gagal simpan riwayat:', error.message)
        }
      } catch {
        setError('Gagal memuat chapter. Coba lagi.')
      }
      setLoading(false)
    }
    load()
  }, [mangaId, chapterId])

  // Muat kecepatan auto scroll tersimpan
  useEffect(() => {
    const saved = Number(localStorage.getItem('kaivel-autoscroll-speed'))
    if (saved >= 20 && saved <= 1500) {
      setAutoSpeed(saved)
      autoSpeedRef.current = saved
    }
  }, [])

  // Ganti chapter → auto scroll berhenti
  useEffect(() => {
    setAutoScroll(false)
    setShowAutoPanel(false)
    setShowChapterList(false)
    setAutoNextIn(null)
    autoNextCancelled.current = false
  }, [chapterId])

  // Scroll progress + bars hilang saat scroll manual
  useEffect(() => {
    function onScroll() {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setReadProgress(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0)

      // Scroll (ke arah mana pun) menyembunyikan bars, kecuali scroll-nya
      // dari auto scroll — bars yang baru dimunculkan lewat ketukan
      // dibiarkan tampil sampai timer-nya habis.
      if (!autoScroll && Math.abs(scrollTop - lastScrollY.current) > 8) {
        setBarsVisible(false)
        setShowChapterList(false)
        if (hideTimer.current) clearTimeout(hideTimer.current)
      }
      lastScrollY.current = scrollTop
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
  }, [autoScroll])

  // Auto scroll loop
  useEffect(() => {
    if (!autoScroll) return
    let raf = 0
    let last = performance.now()
    function step(now: number) {
      const dt = (now - last) / 1000
      last = now
      window.scrollBy(0, autoSpeedRef.current * dt)
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      if (atBottom) {
        setAutoScroll(false)
        setBarsVisible(true)
        return
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    // Sentuhan geser / roda mouse dari user = pause auto scroll
    const pause = () => setAutoScroll(false)
    window.addEventListener('wheel', pause, { passive: true })
    window.addEventListener('touchmove', pause, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', pause)
      window.removeEventListener('touchmove', pause)
    }
  }, [autoScroll])

  function scheduleHide(delay = 4000) {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      setBarsVisible(false)
      setShowChapterList(false)
    }, delay)
  }

  function changeAutoSpeed(v: number) {
    setAutoSpeed(v)
    autoSpeedRef.current = v
    localStorage.setItem('kaivel-autoscroll-speed', String(v))
    scheduleHide()
  }

  function toggleAutoScroll() {
    if (autoScroll) {
      setAutoScroll(false)
      setShowAutoPanel(false)
      scheduleHide()
    } else {
      setAutoScroll(true)
      setShowAutoPanel(true)
      // Bars menghilang sendiri biar bacanya immersive; ketuk panel
      // sekali buat memunculkannya lagi.
      scheduleHide(2500)
    }
  }

  // Tap on panel → toggle bars
  function handlePanelTap(e: React.MouseEvent) {
    // Don't toggle if clicking a link/button inside bars
    const target = e.target as HTMLElement
    if (target.closest('.reader-bottom-bar') || target.closest('.reader-topbar-float')) return
    setBarsVisible(v => {
      if (!v) scheduleHide()
      else if (hideTimer.current) clearTimeout(hideTimer.current)
      return !v
    })
  }

  // Close chapter list on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (chapterListRef.current && !chapterListRef.current.contains(e.target as Node)) {
        setShowChapterList(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const prevChapter = curIdx >= 0 && curIdx < chapters.length - 1 ? chapters[curIdx + 1] : null
  const nextChapter = curIdx > 0 ? chapters[curIdx - 1] : null

  // Di akhir panel + ada chapter berikutnya → hitung mundur 3 detik
  // lalu pindah sendiri. Scroll naik membatalkan hitung mundurnya;
  // tombol Batal mematikan auto-next sampai user scroll naik jauh dulu.
  useEffect(() => {
    if (loading || error || !nextChapter || pages.length === 0) return
    function check() {
      const distBottom = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight)
      if (distBottom > 400) autoNextCancelled.current = false
      if (distBottom <= 120 && !autoNextCancelled.current) {
        setAutoNextIn(prev => (prev === null ? 3 : prev))
      } else if (distBottom > 300) {
        setAutoNextIn(null)
      }
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [loading, error, nextChapter, pages.length, chapterId])

  useEffect(() => {
    if (autoNextIn === null) return
    if (autoNextIn <= 0) {
      if (nextChapter) router.push(`/manga/${mangaId}/${nextChapter.chapter_id}`)
      return
    }
    const t = setTimeout(() => setAutoNextIn(v => (v === null ? null : v - 1)), 1000)
    return () => clearTimeout(t)
  }, [autoNextIn, nextChapter, mangaId, router])

  const mangaTitle = chapters[curIdx]?.manga_title || ''
  const currentChapterName = chapters[curIdx]?.name || chapterName || 'Memuat...'

  return (
    <div className="reader-page" onClick={handlePanelTap}>

      {/* ── Floating Top Bar (Shinigami-style) ── */}
      <div className={`reader-topbar-float${barsVisible ? ' visible' : ''}`}>
        {/* Back to manga detail */}
        <Link
          href={`/manga/${mangaId}`}
          className="reader-topbar-btn"
          onClick={e => e.stopPropagation()}
          title="Kembali"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </Link>

        {/* Chapter breadcrumb */}
        <div className="reader-topbar-title" onClick={e => e.stopPropagation()}>
          <span className="reader-topbar-manga">{mangaTitle || 'Detail'}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ opacity: 0.4 }}>
            <path d="M9 18l6-6-6-6"/>
          </svg>
          <span className="reader-topbar-ch">{currentChapterName}</span>
        </div>

        {/* Home */}
        <Link
          href="/"
          className="reader-topbar-btn"
          onClick={e => e.stopPropagation()}
          title="Beranda"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </Link>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '120px 20px', color: 'var(--gray-2)' }}>
          <div style={{
            width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--red)',
            borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px'
          }} />
          <div style={{ fontSize: 14 }}>Memuat halaman...</div>
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ color: 'var(--red)', marginBottom: 16, fontSize: 14 }}>{error}</div>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Coba Lagi</button>
        </div>
      ) : (
        <div className="reader-images" style={{ paddingBottom: 120 }}>
          {pages.map((p) => (
            <div key={p.page} className="reader-image">
              <img
                src={p.url}
                alt={`Halaman ${p.page}`}
                loading={p.page <= 3 ? 'eager' : 'lazy'}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            </div>
          ))}
        </div>
      )}

      {/* ── Auto next chapter countdown ── */}
      {autoNextIn !== null && nextChapter && (
        <div className="reader-autonext" onClick={e => e.stopPropagation()}>
          <span className="reader-autonext-text">
            Chapter berikutnya dalam <strong>{autoNextIn}</strong> detik
          </span>
          <button
            className="reader-autonext-btn"
            onClick={() => { autoNextCancelled.current = true; setAutoNextIn(null) }}
          >Batal</button>
          <button
            className="reader-autonext-btn reader-autonext-btn--go"
            onClick={() => router.push(`/manga/${mangaId}/${nextChapter.chapter_id}`)}
          >Sekarang</button>
        </div>
      )}

      {/* ── Floating Bottom Bar ── */}
      {!loading && !error && (
        <div ref={chapterListRef} className={`reader-bottom-bar${barsVisible ? ' visible' : ''}`}>
          {/* Progress Bar */}
          <div className="reader-progress-track">
            <div className="reader-progress-fill" style={{ width: `${readProgress}%` }} />
          </div>

          {/* Panel kecepatan auto scroll */}
          {showAutoPanel && (
            <div className="reader-auto-panel" onClick={e => e.stopPropagation()}>
              <span className="reader-auto-label">Auto scroll</span>
              <button
                className="reader-auto-step"
                onClick={() => changeAutoSpeed(Math.max(20, autoSpeed - (autoSpeed > 300 ? 50 : 10)))}
                title="Lebih lambat"
              >−</button>
              <input
                type="range"
                min={20}
                max={1500}
                step={10}
                value={autoSpeed}
                onChange={e => changeAutoSpeed(Number(e.target.value))}
                className="reader-auto-slider"
                aria-label="Kecepatan auto scroll"
              />
              <button
                className="reader-auto-step"
                onClick={() => changeAutoSpeed(Math.min(1500, autoSpeed + (autoSpeed >= 300 ? 50 : 10)))}
                title="Lebih cepat"
              >+</button>
              <span className="reader-auto-value">{autoSpeed} px/dtk</span>
              <button
                className="reader-auto-step reader-auto-close"
                onClick={() => { setShowAutoPanel(false); scheduleHide(autoScroll ? 1200 : 4000) }}
                title="Tutup panel kecepatan"
                aria-label="Tutup panel kecepatan"
              >✕</button>
            </div>
          )}

          <div className="reader-bar-inner" onClick={e => e.stopPropagation()}>
            {/* Prev Chapter */}
            {prevChapter ? (
              <Link href={`/manga/${mangaId}/${prevChapter.chapter_id}`} className="reader-bar-btn" title="Chapter Sebelumnya">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M15 18l-6-6 6-6"/>
                </svg>
                <span className="reader-bar-btn-label">Prev</span>
              </Link>
            ) : (
              <button className="reader-bar-btn" disabled>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.3">
                  <path d="M15 18l-6-6 6-6"/>
                </svg>
                <span className="reader-bar-btn-label">Prev</span>
              </button>
            )}

            {/* Home */}
            <Link href="/" className="reader-bar-btn" title="Beranda">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <span className="reader-bar-btn-label">Home</span>
            </Link>

            {/* Chapter list */}
            <button
              className={`reader-bar-btn reader-bar-btn--chapter${showChapterList ? ' active' : ''}`}
              onClick={() => {
                setShowChapterList(p => !p)
                if (hideTimer.current) clearTimeout(hideTimer.current)
              }}
              title="Daftar Chapter"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="8" y1="6" x2="21" y2="6"/>
                <line x1="8" y1="12" x2="21" y2="12"/>
                <line x1="8" y1="18" x2="21" y2="18"/>
                <line x1="3" y1="6" x2="3.01" y2="6"/>
                <line x1="3" y1="12" x2="3.01" y2="12"/>
                <line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              <span className="reader-bar-btn-label">Chapter</span>
            </button>

            {/* Progress label */}
            <div className="reader-bar-progress-label">
              <span>{Math.round(readProgress)}%</span>
              <span className="reader-bar-btn-label">Progres</span>
            </div>

            {/* Auto scroll play/pause */}
            <button
              className={`reader-bar-btn${autoScroll ? ' active' : ''}`}
              onClick={toggleAutoScroll}
              title={autoScroll ? 'Pause auto scroll' : 'Mulai auto scroll'}
            >
              {autoScroll ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1"/>
                  <rect x="14" y="4" width="4" height="16" rx="1"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l10.5-6.86a1.03 1.03 0 0 0 0-1.76L9.56 4.26A1.03 1.03 0 0 0 8 5.14z"/>
                </svg>
              )}
              <span className="reader-bar-btn-label">Auto</span>
            </button>

            {/* Next Chapter */}
            {nextChapter ? (
              <Link href={`/manga/${mangaId}/${nextChapter.chapter_id}`} className="reader-bar-btn reader-bar-btn--next" title="Chapter Berikutnya">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M9 18l6-6-6-6"/>
                </svg>
                <span className="reader-bar-btn-label">Next</span>
              </Link>
            ) : (
              <button className="reader-bar-btn" disabled>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.3">
                  <path d="M9 18l6-6-6-6"/>
                </svg>
                <span className="reader-bar-btn-label">Next</span>
              </button>
            )}
          </div>

          {/* Chapter List Popup */}
          {showChapterList && (
            <div className="reader-chapter-popup">
              <div className="reader-chapter-popup-header">
                <span>Daftar Chapter</span>
                <button onClick={() => setShowChapterList(false)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                  </svg>
                </button>
              </div>
              <div className="reader-chapter-popup-list">
                {chapters.map((ch, i) => (
                  <Link
                    key={ch.chapter_id}
                    href={`/manga/${mangaId}/${ch.chapter_id}`}
                    className={`reader-chapter-popup-item${i === curIdx ? ' active' : ''}`}
                    onClick={() => setShowChapterList(false)}
                  >
                    <span>{ch.name}</span>
                    {i === curIdx && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                      </svg>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
