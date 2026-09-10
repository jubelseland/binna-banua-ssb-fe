# Pengumuman — Technical Handoff

**Terakhir diperbarui:** 10 September 2026  
**Scope:** PWA siswa dan PWA pelatih  
**Status integrasi:** dummy lokal. Endpoint backend **belum ada**. Jangan panggil API sampai kontrak divalidasi dan flag di service dihidupkan.

Modul ini adalah **artikel pengumuman resmi SSB**, bukan inbox notifikasi. Notifikasi sudah live; pengumuman masih placeholder di halaman detail + teaser dashboard.

## Ringkasan

Alur saat ini:

1. Dashboard siswa menampilkan banner hardcode **Pendaftaran Turnamen Musim Panas 2026 Dibuka!** → `/siswa/pengumuman/turnamen-musim-panas`.
2. Dashboard pelatih menampilkan kartu hardcode **Briefing Pelatih Mingguan** → `/pelatih/pengumuman/briefing-pelatih`.
3. Halaman detail siswa dan pelatih memakai **dummy in-page yang sama** (`getNotificationDetail(id)`). Tidak ada `lib/api/announcements/*`.
4. ID yang tidak dikenal tetap merender fallback demo, jadi route tidak 404.
5. Tombol share membuka `AnnouncementShareSheet` (WhatsApp, Instagram, salin tautan). Payload share memakai `window.location.href`, jadi URL live nanti ikut terkirim tanpa ubah sheet.
6. Inbox notifikasi **sudah** bisa deep-link ke `/siswa|pelatih/pengumuman/{id}` lewat `announcement_id` atau `notification.id`. Target itu masih jatuh ke dummy.

Tidak ada halaman daftar `/pengumuman`. Hanya teaser dashboard + detail `[id]`.

## Route

| Route | Implementasi | Sumber data |
|---|---|---|
| `/siswa/pengumuman/[id]` | `app/siswa/pengumuman/[id]/page.tsx` | Dummy lokal |
| `/pelatih/pengumuman/[id]` | `app/pelatih/pengumuman/[id]/page.tsx` | Dummy lokal, salinan siswa |
| `/siswa/dashboard` | `app/siswa/dashboard/page.tsx` | Banner hardcode |
| `/pelatih/dashboard` | `app/pelatih/dashboard/page.tsx` | Kartu hardcode |

Entry notifikasi: `getNotificationHref()` di `lib/api/notifications/notifications.catalog.ts` untuk `kind === "announcement"` → `{prefix}/pengumuman/{announcement_id \|\| notification.id}`.

## Dummy yang dipakai UI

Lookup ada di kedua halaman detail (belum diekstrak):

| `id` | Dipakai dari | Judul |
|---|---|---|
| `turnamen-musim-panas` | Banner dashboard siswa | Pendaftaran Turnamen Musim Panas 2026 Dibuka! |
| `briefing-pelatih` | Kartu dashboard pelatih | Briefing Pelatih Mingguan |
| *(selain itu)* | Fallback | Pengumuman Resmi Sekolah Sepak Bola |

Shape dummy:

```ts
{
  title: string
  category: string        // contoh "📢 Info SSB"
  date: string            // label sudah diformat, bukan ISO
  author: string          // ada di data, belum dirender
  content: string         // paragraf dipisah `\n`
  accentColor: "sky" | "amber" | "rose" | "emerald"
  icon: "megaphone"
}
```

Yang ditampilkan sekarang: badge kategori, judul, tanggal terbit, isi. `author` tidak tampil. `accentColor` mengatur warna badge (sky / amber / rose / emerald).

## Yang belum ada

Layer domain mengikuti modul lain **belum dibuat**:

```text
lib/api/announcements/announcements.schemas.ts
lib/api/announcements/announcements.catalog.ts
lib/api/announcements/announcements.mock.ts
lib/api/announcements/announcements.service.ts
lib/api/announcements/use-announcements.ts
```

Halaman detail masih `useState` + `useEffect` + objek hardcode. Tidak ada TanStack Query, tidak ada Zod, tidak ada flag `ANNOUNCEMENT_API_ENABLED`.

Dua halaman detail hampir identik. Saat wiring API, satukan ke satu view shared (misalnya `components/features/announcements/announcement-detail-view.tsx`) lalu kedua route hanya beda prefix role.

## Kontrak API yang diharapkan

Usulan mengikuti prefix PWA yang sudah dipakai (`/api/v1/pwa/student/...` dan `/api/v1/pwa/coach/...`). **Belum dikonfirmasi backend.** Jangan hardcode path ini di service sebelum Bruno/kontrak Laravel ada.

```text
GET /api/v1/pwa/student/announcements
GET /api/v1/pwa/student/announcements/:id
GET /api/v1/pwa/coach/announcements
GET /api/v1/pwa/coach/announcements/:id

Authorization: Bearer <token>
```

Kalau backend memilih resource bersama (satu endpoint untuk kedua role, beda audience di query/token), cukup satu pasang GET list + GET detail. Frontend tetap boleh pecah service `listMine` / `listCoach` di atas path yang sama.

Envelope yang diharapkan, sama seperti modul lain:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": {},
  "meta": null
}
```

### Model UI yang harus keluar dari parser

Jangan render payload Laravel mentah. Normalisasi ke bentuk yang halaman detail sudah pakai:

```ts
Announcement {
  id: string
  title: string
  body: string
  category?: string
  publishedAt: string      // ISO dari API
  authorName?: string
  accent?: "sky" | "amber" | "rose" | "emerald"
  audience?: "all" | "student" | "coach"
}
```

Mapping tampilan:

| UI | Sumber yang masuk akal |
|---|---|
| Judul | `title` / `name` |
| Isi | `body` / `content` / `description` (boleh HTML CKEditor; dummy sekarang plain text + `\n`) |
| Badge | `category` / `type` / `kind` |
| Tanggal | `published_at` / `created_at` → format di catalog, **bukan** string hardcode |
| Penulis | `author.name` / `published_by` — field sudah ada di dummy, belum di UI |
| Warna badge | `accent` dari backend, atau map kategori di catalog |

`.passthrough()` pada schema supaya field extra Laravel tidak merusak parse.

### List vs detail

- **List** dipakai dashboard (banner/kartu terbaru, 1 item) dan nanti halaman daftar jika produk minta.
- **Detail** dipakai `/pengumuman/[id]`. ID di URL harus UUID/ULID yang sama dengan `announcement_id` di notifikasi.

Dummy slug `turnamen-musim-panas` / `briefing-pelatih` **tidak** boleh tetap jadi ID produksi. Setelah live, dashboard membaca item terbaru dari GET list, bukan path hardcode.

### Relasi ke notifikasi

Inbox notifikasi sudah live. Jangan campur:

| Modul | Endpoint | Halaman |
|---|---|---|
| Notifikasi | `GET /api/v1/pwa/notifications` | `/siswa/notifikasi`, `/pelatih/notifikasi` |
| Pengumuman | *belum ada* | `/siswa/pengumuman/[id]`, `/pelatih/pengumuman/[id]` |

Notifikasi jenis `announcement` hanya **pintu masuk**. Body lengkap harus dari GET pengumuman, bukan dari `notification.body`.

Deep link yang sudah ada:

```ts
kind === "announcement"
  → `${prefix}/pengumuman/${announcement_id || related_id || notification.id}`
```

Backend harus mengisi `announcement_id` (atau `related_id`) yang sama dengan ID detail. Kalau hanya `notification.id` yang dikirim, GET detail akan 404.

## Share

`components/features/announcements/announcement-share-sheet.tsx` memakai `components/ui/bottom-sheet.tsx`.

Tiga shortcut saja:

| Aksi | Perilaku |
|---|---|
| WhatsApp | `https://wa.me/?text=` judul + URL halaman |
| Instagram | salin teks share, lalu buka `instagram.com` (tidak ada share URL resmi) |
| Salin | copy `window.location.href` |

i18n ada di `lib/i18n/dictionaries/common.ts` (`announcement_*`), id + en. Sheet tidak perlu diubah saat API live, selama judul detail tetap di-pass sebagai prop `title`.

## File utama

```text
app/siswa/pengumuman/[id]/page.tsx
app/pelatih/pengumuman/[id]/page.tsx
app/siswa/dashboard/page.tsx
app/pelatih/dashboard/page.tsx
components/features/announcements/announcement-share-sheet.tsx
components/ui/bottom-sheet.tsx
lib/api/notifications/notifications.catalog.ts
lib/i18n/dictionaries/common.ts
```

## Langkah wiring (ketika endpoint siap)

1. Pastikan kontrak Bruno/Laravel (path, field, audience siswa vs pelatih).
2. Tambah `lib/api/announcements/*` dengan flag `ANNOUNCEMENT_API_ENABLED = false` dulu; pindahkan dummy ke `announcements.mock.ts`.
3. Satukan UI detail siswa/pelatih ke satu komponen shared.
4. Ganti `getNotificationDetail` dengan `useAnnouncement(id)`.
5. Dashboard: GET list, ambil item terbaru, `router.push(\`/${role}/pengumuman/${item.id}\`)`.
6. Empty/error: ID tidak ada → 404/empty, **bukan** fallback demo.
7. Hidupkan flag hanya setelah parse Zod lolos di data nyata.
8. Uji deep link notifikasi `announcement_id` → detail live.

## QA Minimum (dummy sekarang)

1. Login siswa → dashboard → **Lihat Detail** → `/siswa/pengumuman/turnamen-musim-panas`.
2. Pastikan judul turnamen, badge, tanggal, dan isi dummy tampil.
3. Ketuk share → sheet 3 shortcut (WhatsApp, Instagram, Salin).
4. Salin tautan → toast **Tautan pengumuman disalin!**
5. Buka ID acak, misalnya `/siswa/pengumuman/foo` → fallback demo, bukan blank.
6. Login pelatih → dashboard → kartu pengumuman → `/pelatih/pengumuman/briefing-pelatih`.
7. Share sheet pelatih sama (komponen shared).
8. Ketuk notifikasi ber-kind pengumuman (jika ada) → tetap masuk halaman dummy dengan ID dari notifikasi.

## QA Minimum (setelah API live)

1. GET list siswa/pelatih terpanggil dari dashboard (Bearer).
2. Banner/kartu memakai judul + ID live, bukan slug dummy.
3. GET detail terpanggil di `/pengumuman/{id}`.
4. ID tidak ada → empty/error, bukan artikel demo.
5. Notifikasi `announcement_id` membuka detail yang sama.
6. Share WhatsApp memuat URL production/path live, bukan slug dummy.

## Catatan / TODO

- Endpoint belum ada; semua konten dummy.
- Tidak ada list page; produk belum minta `/pengumuman` index.
- `author` sudah ada di dummy, belum di UI. Boleh ditambah saat data live punya publisher.
- Body dummy plain text. Kalau BE kirim HTML CKEditor, pakai renderer yang sama dengan materi jadwal, jangan `split("\\n")`.
- Halaman siswa vs pelatih diduplikasi; hapus duplikasi saat pindah ke service.
- Jangan reuse `lib/api/notifications` sebagai sumber isi artikel.
