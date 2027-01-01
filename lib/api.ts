const BASE = process.env.SHINIGAMI_API_URL || 'https://api.shinigami.io'
const ORIGIN = process.env.SHINIGAMI_ORIGIN || 'https://app.shinigami.asia'

const HEADERS = {
  Accept: 'application/json',
  DNT: '1',
  Origin: ORIGIN,
  'Sec-GPC': '1',
  'X-Requested-With': 'KaiVelApp',
}

export async function shngmFetch(path: string, params?: Record<string, string | number>) {
  const url = new URL(`${BASE}${path}`)
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)))
  }
  const res = await fetch(url.toString(), {
    headers: HEADERS,
    next: { revalidate: 60 },
  })
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`)
  return res.json()
}

// ── Manga List ────────────────────────────────
// API mengabaikan `page`/`page_size` (selalu balas 12 item pertama).
// Pagination yang berlaku: `limit` + `offset`, dan meta hanya berisi
// `has_next`/`limit`/`offset` — tidak ada total_page/total_record.
function offsetFor(page: number, limit: number) {
  return Math.max(0, (Math.max(1, page) - 1) * limit)
}

// Total judul tidak dikirim API; jumlah facet format adalah hitungan
// terdekat yang tersedia (mis. manga+manhua+manhwa untuk semua judul).
export function getTotalRecord(data: any, format?: string) {
  const facet = data?.facet?.['taxonomy.Format.slug']
  if (!facet) return Array.isArray(data?.data) ? data.data.length : 0
  if (format) return facet[format] || 0
  return Object.values(facet).reduce((sum: number, n: any) => sum + (Number(n) || 0), 0)
}

export async function getPopular(page = 1, limit = 30) {
  return shngmFetch('/v1/manga/list', { limit, offset: offsetFor(page, limit), sort: 'popularity' })
}

export async function getLatest(page = 1, limit = 30) {
  return shngmFetch('/v1/manga/list', { limit, offset: offsetFor(page, limit), sort: 'latest' })
}

export async function searchManga(q: string, page = 1, limit = 30) {
  return shngmFetch('/v1/manga/list', { limit, offset: offsetFor(page, limit), q })
}

export async function getMangaByGenre(genre: string, page = 1, limit = 30) {
  return shngmFetch('/v1/manga/list', { limit, offset: offsetFor(page, limit), genre })
}

export async function getMangaByCountry(countryId: string, page = 1, limit = 30) {
  return shngmFetch('/v1/manga/list', { limit, offset: offsetFor(page, limit), country_id: countryId })
}

// Filter by format slug (manhwa/manhua/manga) — parameter yang benar dari API
export async function getMangaByFormat(format: string, page = 1, limit = 30, sort = 'popular') {
  return shngmFetch('/v1/manga/list', {
    limit,
    offset: offsetFor(page, limit),
    format,
    sort: sort === 'latest' ? 'latest' : 'popularity',
  })
}

// ── Manga Detail ──────────────────────────────
export async function getMangaDetail(mangaId: string) {
  return shngmFetch(`/v1/manga/detail/${mangaId}`)
}

// ── Chapters ──────────────────────────────────
// API mengabaikan page_size: default cuma 12 chapter per request. Parameter yang berlaku `limit`
// (maks 1000) + `cursor`. Jadi semua halaman dikumpulkan sampai has_next habis.
export async function getChapterList(mangaId: string) {
  const all: any[] = []
  let cursor: string | undefined
  for (let i = 0; i < 100; i++) {
    const res = await shngmFetch(`/v1/chapter/${mangaId}/list`, { limit: 1000, ...(cursor ? { cursor } : {}) })
    const page = res?.data
    if (!Array.isArray(page) || page.length === 0) break
    all.push(...page)
    if (!res?.meta?.has_next || !res.meta.next_cursor || res.meta.next_cursor === cursor) break
    cursor = res.meta.next_cursor
  }
  return all
}

// ── Chapter Pages ─────────────────────────────
export async function getChapterPages(chapterId: string) {
  return shngmFetch(`/v1/chapter/detail/${chapterId}`)
}
