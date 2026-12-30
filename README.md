# KaiVeL

Website baca manga/manhwa/manhua (data dari API Shinigami). Next.js 16 App Router.

## Live

- https://kaivel.anggahrm.cv — Cloudflare Tunnel `kaivel` → `next start -p 3200` (PC ini, `Startup\kaivel.bat`)
- https://kai-ve-l.vercel.app — project Vercel `kai-ve-l` (team `kairell1s-projects`), auto-deploy dari push branch `main`

## Jalankan lokal

```bash
npm install
npm run dev                                  # development :3000
npm run build && npm run start -- -p 3200    # produksi
```

## Backend

- **Auth, bookmark, riwayat baca, profil, global chat, storage avatar**: Supabase project `ldutoqwspdcohzekxibh` (env `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Perhatikan ref-nya `...zekxibh`, bukan `...zelxibh` (sering typo → DNS NXDOMAIN).
- Tabel: `profiles`, `bookmarks`, `reading_history` (unique `user_id,manga_id,chapter_id`; kolom hanya `chapter_name` + `read_at`, tanpa judul/cover manga), `global_chat`; bucket storage `avatars` (public). Skema lengkap di `SUPABASE_SETUP.md` + `.migration.js`.
- **Data manga**: proxy ke API Shinigami di `lib/api.ts` → `app/api/manga/*`.

## Struktur

- `app/page.tsx` home, `app/explore`, `app/search`, `app/chat`, `app/profile`, `app/manga/[mangaId]`, `app/manga/[mangaId]/[chapterId]` (reader)
- `components/*`, `app/globals.css`, `lib/supabase/{client,server}.ts`
- `lib/api.ts` — `getChapterList()` ambil semua chapter (API mengabaikan `page_size`; pakai `limit=1000` + `cursor`)
