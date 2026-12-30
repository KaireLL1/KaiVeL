# KaiVel

Website baca manga/manhwa/manhua (data dari API Shinigami). Next.js 16 App Router.

## Live

- https://kaivel.anggahrm.cv (Cloudflare Tunnel `kaivel` → `http://127.0.0.1:3200`)
- Proses jalan di PC ini: `next start -p 3200` + `cloudflared tunnel --config ~/.cloudflared/kaivel.yml run kaivel`

## Jalankan lokal

```bash
npm install
npm run dev          # development :3000
npm run build && npm run start -- -p 3200   # produksi
```

## Backend data

Tidak ada Supabase lagi. Auth (email + password, cookie session HMAC), bookmark, riwayat baca, profil (avatar data-URL), dan global chat (polling 3 detik) disimpan di `data/db.json` (gitignored, dibuat otomatis). Logika: `lib/store.ts`. Endpoint: `app/api/{auth,profile,bookmarks,history,chat}/route.ts`.

Backup = copy folder `data/` (`db.json` + `secret`). Secret cookie ada di `data/secret` atau env `KAIVEL_SECRET`.

## Struktur

- `app/page.tsx` home, `app/explore`, `app/search`, `app/chat`, `app/profile`, `app/manga/[mangaId]`, `app/manga/[mangaId]/[chapterId]` (reader)
- `app/api/*` proxy ke API Shinigami (`lib/api.ts`) + backend lokal
- `components/*`, `app/globals.css`
- `lib/api.ts` — `getChapterList()` ambil semua chapter (API: `limit` + `cursor`, default cuma 12/request)
