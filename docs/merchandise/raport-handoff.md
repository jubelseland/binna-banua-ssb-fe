# Raport Evaluasi Siswa — Handoff

**Tanggal:** 2026-09-10  
**Status:** Live API. Daftar, filter periode, preview, dan unduhan sudah jalan.  
**Scope:** PWA Siswa — `/siswa/raport`  
**Tidak ada** halaman pelatih untuk modul ini.

---

## 1) Ringkas

Modul **Raport Evaluasi** menampilkan berkas raport yang diunggah pelatih/admin. Data sudah dari Laravel, bukan mock.

Alur siswa:

1. Dashboard → Raport → `/siswa/raport`.
2. Halaman memuat daftar milik siswa yang login.
3. Kartu hero memakai profil siswa (sesi + `useStudentProfile`).
4. Tombol filter di kanan header membuka bottom sheet periode.
5. Filter berjalan di frontend dari `training_period` pada response daftar. Tidak ada query param ke API.
6. **Lihat detail** membuka bottom sheet preview. GET per-ID dipakai agar signed URL preview masih segar.
7. **Unduh file** memanggil endpoint download terpisah (blob), bukan `file_path` dari list.

Tidak ada flag `REPORT_API_ENABLED`. Service langsung hit API.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/raport` | `app/siswa/raport/page.tsx` | Daftar, hero, filter, sheet detail |
| Entry dashboard | `app/siswa/dashboard/page.tsx` | Menu `dash_menu_report` → `/siswa/raport` |
| Notifikasi mock | `app/siswa/notifikasi/page.tsx` | `targetRoute: "/siswa/raport"` |

### Domain layer

| File | Peran |
|---|---|
| `lib/api/reports/reports.schemas.ts` | Zod list/detail + `training_period`. `.passthrough()` |
| `lib/api/reports/reports.catalog.ts` | Judul, label periode, opsi filter |
| `lib/api/reports/reports.service.ts` | GET list, GET detail, GET download blob |
| `lib/api/reports/use-reports.ts` | Query + mutation unduh |

### UI

| File | Peran |
|---|---|
| `app/siswa/raport/_components/report-filter-sheet.tsx` | Bottom sheet pilih periode |
| `app/siswa/raport/_components/report-detail-sheet.tsx` | Preview + unduh |
| `store/report-ui-store.ts` | `selectedReportId` untuk sheet detail |
| `components/ui/bottom-sheet.tsx` | Primitive sheet (dipakai filter + detail) |

### i18n

`lib/i18n/dictionaries/student/raport.ts` — keys `student_raport_*` (id/en). Wiring di `dictionaries.ts` sudah ada.

`components/cards/RaportCard.tsx` **tidak dipakai**. Itu sisa UI tabel nilai (materi/bobot) dari desain lama. Jangan dihidupkan kembali kecuali BE mengirim breakdown nilai.

---

## 3) Alur Siswa

1. Loading: skeleton 2 kartu.
2. Error: pesan + **Coba lagi**.
3. Kosong: “Belum ada raport”.
4. Ada data: kartu per raport. Judul `Raport {nama periode}`. Subjudul bulan + tahun `end_date` (UTC).
5. Filter aktif: tombol header jadi sky + titik amber. Count mengikuti hasil filter.
6. Filter tidak menghasilkan item: empty khusus + tombol Reset.
7. Back header ke `/siswa/dashboard`. Unmount menutup sheet detail.

Hero avatar: `resolveAvatarUrl(...)`, fallback `/agim.png`. Meta: `Pemain (posisi) • KU-…` jika field profil ada.

---

## 4) Kontrak API

Auth: `Authorization: Bearer` JWT (`bb.access_token`). List/detail lewat `fetchApi` `requireAuth`. Download memakai `fetch` mentah karena response blob.

```text
GET /api/v1/pwa/student/reports
GET /api/v1/pwa/student/reports/:reportId
GET /api/v1/pwa/student/reports/:reportId/download
```

### GET daftar / detail

`data` list = array. `data` detail = satu objek atau `null`. Envelope:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": [],
  "meta": null
}
```

Contoh item:

```json
{
  "id": "01a08830-f6f4-7304-957e-9266aa47485f",
  "tenant_id": "01a0656d-f897-72d0-b705-073b609004e0",
  "student_id": "01a0656d-fae3-72e9-8f2d-2e2c8809d46c",
  "training_period_id": "01a06fe9-91d2-731f-a7d8-dfb11dfb9d19",
  "file_path": "https://....r2.cloudflarestorage.com/dev-ssb/students/reports/....jpg?X-Amz-Expires=600&...",
  "original_name": "pp_cartoon_under1mb.jpg",
  "mime_type": null,
  "file_size": null,
  "uploaded_by": "01a0656d-fa47-71fb-9f71-c64d7346bffe",
  "created_at": "2026-09-09T22:01:45.000000Z",
  "updated_at": "2026-09-09T22:01:45.000000Z",
  "training_period": {
    "id": "01a06fe9-91d2-731f-a7d8-dfb11dfb9d19",
    "name": "Training",
    "start_date": "2026-09-05T00:00:00.000000Z",
    "end_date": "2027-01-04T00:00:00.000000Z",
    "is_active": true
  }
}
```

`file_path` adalah signed URL R2 (~600 detik). Jangan cache URL list untuk preview. Detail di-fetch `cache: "no-store"`.

`mime_type` dan `file_size` boleh `null`. Preview lalu melihat ekstensi `original_name` / path.

`average_score` ada di schema, **belum ditampilkan**.

### GET download

Header: `Accept: application/pdf,image/*,application/octet-stream,*/*`.

Nama file, urutan:

1. `Content-Disposition` (`filename*` / `filename`)
2. `original_name`
3. `raport-{id}` + ekstensi dari MIME (`pdf`, `jpg`, `png`, `webp`)

401 pada download membersihkan sesi (`clearSession`). Response JSON/HTML atau blob kosong dianggap gagal.

---

## 5) Filter Periode

Client-side. Opsi unik dari daftar lewat `getReportPeriodOptions()`.

| Nilai | Artinya |
|---|---|
| `null` | Semua periode |
| `training_period.id` atau `training_period_id` | Raport periode itu |
| `__unassigned__` | Raport tanpa periode (hanya muncul jika ada item tanpa id) |

Urutan opsi: periode aktif dulu, lalu `start_date` terbaru. Unassigned di paling bawah.

Sheet memakai draft/apply seperti merchandise:

- buka sheet → draft = filter yang sedang dipakai
- **Terapkan** menulis filter
- **Reset** kembali ke semua periode dan menutup sheet
- tutup tanpa Terapkan membuang draft

State filter **lokal di page** (`useState`), bukan Zustand.

---

## 6) Preview & Download

Sheet detail merge item list + GET per-ID. Preview **hanya** dari URL detail yang sudah fresh (`!isPlaceholderData`).

| Jenis | Deteksi | Render |
|---|---|---|
| Gambar | `mime_type` image/* atau `.jpg/.png/.webp/.gif/.svg` | `<img>` |
| PDF | `mime_type` pdf atau `.pdf` | `<iframe>` |
| Lainnya | selain itu | pesan format tidak bisa di-preview |

Gambar tidak lewat Next Image optimizer — URL signed dan kadaluarsa.

Unduh selalu lewat endpoint download, termasuk saat preview gagal.

---

## 7) React Query & Zustand

```ts
reportQueryKeys = {
  all: ["student-reports"],
  mine: (studentScope) => ["student-reports", "mine", studentScope],
  detail: (reportId) => ["student-reports", "detail", reportId],
}

useStudentReports(storedUser?.id)
useStudentReport(reportId)        // enabled jika ada id; placeholder dari list cache
useDownloadStudentReport()        // mutation blob
```

`useReportUiStore`:

- `selectedReportId`
- `openReportDetail(id)`
- `closeReportDetail()`

---

## 8) Judul & Tanggal

`getReportTitle(report, lang)`:

1. `training_period.name` jika ada
2. `original_name` tanpa ekstensi
3. fallback “Raport evaluasi”
4. jika subject sudah diawali `raport`/`report`, dipakai utuh; selain itu di-prefix `Raport `

Label kartu: bulan + tahun `end_date` → `start_date` → `created_at` (UTC).  
Label detail/filter: rentang `start_date – end_date`.

---

## 9) Yang Sudah Aman

- Live list + detail + download tanpa mock.
- Filter periode dari nested `training_period`.
- Preview gambar dan PDF; format lain tetap bisa diunduh.
- Signed URL list tidak dipakai untuk preview.
- Empty, error, empty-filter, retry.
- i18n id/en.
- Schema `.passthrough()` — field extra Laravel tidak merusak parse.
- 401 download logout.

---

## 10) Yang Belum / TODO

- Tidak ada halaman pelatih (unggah/kelola raport) di PWA ini.
- `average_score` belum di UI.
- Tidak ada query API `training_period_id`; filter hanya di klien. Pagination BE akan butuh filter server-side.
- `RaportCard` tabel nilai masih di repo, unused.
- Key i18n `student_raport_academic_year` dan `student_raport_detail_refreshing` tidak terpakai.
- Signed URL ~600s: biarkan GET detail; jangan simpan `file_path` lama.
- QA: siswa tanpa raport (`data: []`); `mime_type: null`; PDF vs JPG; periode `is_active: false`.

---

## 11) QA Minimum

```bash
bun dev
# NEXT_PUBLIC_API_BASE_URL mengarah ke staging
```

1. Login siswa → Dashboard → Raport.
2. Pastikan GET `/api/v1/pwa/student/reports` terpanggil.
3. Hero nama/foto sesuai profil; daftar menampilkan semua item.
4. Buka filter: opsi **Semua periode** + setiap `training_period.name` + rentang tanggal + badge **Aktif** jika `is_active`.
5. Terapkan satu periode → list dan count menyusut. Tombol filter biru.
6. Reset → semua item kembali.
7. **Lihat detail** → GET per-ID; preview gambar atau PDF.
8. **Unduh file** → blob tersimpan dengan nama yang benar; toast sukses.
9. Hard refresh halaman kosong (belum ada raport) dan error jaringan + retry.

---

## 12) File Sentuh Sprint Ini

```text
app/siswa/raport/page.tsx
app/siswa/raport/_components/report-detail-sheet.tsx
app/siswa/raport/_components/report-filter-sheet.tsx
lib/api/reports/reports.catalog.ts
lib/api/reports/reports.schemas.ts
lib/api/reports/reports.service.ts
lib/api/reports/use-reports.ts
lib/i18n/dictionaries/student/raport.ts
store/report-ui-store.ts
docs/raport-handoff.md
```

---

> Visual: mobile PWA `bg-slate-50`, hero sky `from-sky-500 to-blue-600`, kartu `rounded-[20px]`. Jangan redesign. Handoff lain: `docs/cidera/HANDOFF.md`, `docs/team-tim-handoff.md`, `docs/merchandise-handoff.md`.
