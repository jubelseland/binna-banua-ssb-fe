# Cedera / Injury — Audit & Handoff

**Tanggal:** 2026-09-08  
**Status:** PWA siswa memakai live API; flow pelatih masih memakai mock localStorage.
**Scope:** PWA Siswa — pengajuan cedera; PWA Pelatih — antrean + rekomendasi + status

---

## 1) Ringkas

Modul cidera berubah dari “pilih bagian tubuh → dummy rumah sakit → submit” menjadi **alur pengajuan medis**:

1. Siswa ajukan laporan (form kategori + kronologi → API).
2. Pelatih lihat antrean, isi rekomendasi + opsional faskes, update status (`reviewed` / `recovering` / `recovered`).
3. Siswa lihat cidera aktif di list; riwayat di halaman terpisah; rekomendasi + rujukan muncul di kartu.

Data siswa memakai endpoint live. Flow pelatih sementara tetap memakai mock + `localStorage` (`ssb-injury-reports`).

Tidak ada upload lampiran/foto di flow cidera (sengaja dihapus). Form izin masih boleh punya surat.

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/cidera` | `app/siswa/cidera/page.tsx` | List aktif + CTA ajukan → form dengan dropdown kategori |
| `/siswa/cidera/riwayat` | `app/siswa/cidera/riwayat/page.tsx` | Semua laporan siswa (bukan hanya recovered) |
| `/pelatih/cidera` | `app/pelatih/cidera/page.tsx` | Stats + tab + kartu rekomendasi/status |
| Entry siswa | `app/siswa/lainnya/page.tsx` | Menu “Cidera” |
| Entry pelatih | `app/pelatih/dashboard/page.tsx` | Shortcut cidera |

### Domain layer

| File | Peran |
|---|---|
| `lib/api/injuries/injuries.schemas.ts` | Zod: kategori, severity, status, report, recommendation, payloads |
| `lib/api/injuries/injuries.catalog.ts` | `INJURY_CATEGORIES`, style severity/status, `todayIsoDate`, `formatIdDate` |
| `lib/api/injuries/injuries.mock.ts` | Persist localStorage + seed Andi (pending) / Bima (recovering) |
| `lib/api/injuries/injuries.service.ts` | Live student API + mock/API switch untuk flow pelatih |
| `lib/api/injuries/use-injuries.ts` | React Query hooks + invalidate `["injuries"]` |
| `store/injury-form-store.ts` | Zustand state untuk view, draft, dan error form siswa |

### UI / kartu

| File | Peran |
|---|---|
| `components/cards/CideraReportCard.tsx` | Kartu laporan siswa dari kontrak `category` + `detail` |
| `components/cards/CideraCard.tsx` | `HospitalCard` untuk flow mock/legacy pelatih |
| `components/ui/date-picker.tsx` | Popover + Calendar shadcn (locale ID) |
| `components/ui/calendar.tsx` | react-day-picker v10, style new-york + locale |
| `components/ui/{button,input,textarea,label,popover,toggle,toggle-group}.tsx` | Primitive shadcn dipakai form cidera |

### i18n

| File | Peran |
|---|---|
| `lib/i18n/dictionaries/student/cidera.ts` | Keys siswa (`student_injury_*`, `injury_cat_*`) |
| `lib/i18n/dictionaries/coach/cedera.ts` | Keys pelatih (`coach_injury_*`) |
| `lib/i18n/dictionaries.ts` | Wiring merge dictionary |

## 3) Alur Siswa

Views di satu page (`list` | `form`):

1. **List** — sticky header + History → `/siswa/cidera/riwayat`; CTA **Ajukan Laporan Cedera** di atas; daftar cidera aktif dari live endpoint.
2. **Form** — info sky banner, dropdown 6 kategori, **Tanggal**, **Tingkat keluhan**, **Kronologi** (Textarea), submit.
   - Halaman grid pemilihan lokasi terpisah sudah dihapus.
   - Tanggal dan severity dikelola sebagai state form; kontrak POST terbaru tetap hanya mengirim `category` dan `detail`.

Setelah submit → toast → invalidasi TanStack Query → kembali list.

## 4) Alur Pelatih

Header navy `#0D47A1` (pola mirip izin).

- Stats: menunggu (`pending`) / sedang cidera (`reviewed|recovering`) / pulih (`recovered`).
- Tabs: semua | pending | active | recovered.
- Per kartu:
  - Textarea rekomendasi + Input nama/telepon faskes (opsional).
  - Simpan rekomendasi → status biasanya jadi `reviewed` (lihat mock).
  - Tombol update status → `recovering` / `recovered`.

## 5) Model Data

Live API siswa:

```ts
StudentInjury {
  id, category, detail, status?, created_at?, updated_at?
}
```

Model mock/legacy pelatih:

```ts
category_id: "lutut" | "engkel" | "paha" | "kepala" | "bahu" | "lainnya"
severity: "ringan" | "sedang" | "berat"
status: "pending" | "reviewed" | "recovering" | "recovered"
can_train: boolean   // FE: ringan → true; selain itu false

InjuryReport {
  id, student_id, student_name, student_class, student_avatar?,
  category_id, occurred_on (YYYY-MM-DD), severity, description,
  can_train, status,
  recommendation?: { note, coach_name, created_at, referrals[] } | null,
  created_at, updated_at
}

InjuryReferral {
  id, name, type: "RS Olahraga" | "Fisioterapi" | "Klinik Umum",
  distance?, address?, phone?, specialty?
}
```

Mock storage key: **`ssb-injury-reports`** (sama-browser). Seed default: Andi pending engkel; Bima recovering lutut + faskes.

## 6) Kontrak API

```
GET    /api/v1/pwa/student/injuries
POST   /api/v1/pwa/student/injuries
GET    /api/v1/pwa/coach/injuries
PATCH  /api/v1/pwa/coach/injuries/:id/recommend
PATCH  /api/v1/pwa/coach/injuries/:id/status
Auth: Bearer JWT (bb.access_token) via fetchApi requireAuth
```

**POST body siswa (create)** — selaras `submitInjuryPayloadSchema`:

```json
{
  "category": "Cedera kaki",
  "detail": "Kaki terasa sakit setelah latihan."
}
```

**PATCH recommend:**

```json
{
  "note": "...",
  "coach_name": "...",
  "referrals": [{ "id", "name", "type", "phone?", "specialty?" }]
}
```

**PATCH status:**

```json
{ "status": "recovering" }
```

Response shape siswa yang diterima FE:

```ts
{ success?: boolean, message?: string, data?: StudentInjury | StudentInjury[] | null, meta?: unknown }
```

## 7) React Query

```ts
injuryQueryKeys = {
  all: ["injuries"],
  mine: (studentId) => ["injuries", "mine", studentId],
  coach: ["injuries", "coach"],
}
```

Hooks: `useStudentInjuries`, `useCoachInjuries`, `useCreateInjury`, `useRecommendInjury`, `useUpdateInjuryStatus`.  
Mutations invalidate `["injuries"]` (semua cabang).

`studentId` fallback FE: `user?.id || "siswa-local"`.

## 8) DatePicker / shadcn (catatan sprint)

- Trigger full width: jangan andalkan `Button` (`inline-flex shrink-0`) — pakai `button` + `buttonVariants` + `flex w-full`.
- Popover kalender: `w-[var(--radix-popover-trigger-width)]`, `border-0`.
- Calendar: `react-day-picker@^10`, locale `id` dari `react-day-picker/locale`, format tampilan trigger `date-fns` + `date-fns/locale` `id`.
- `timeZone` di-set client-side (`useEffect`) supaya tidak hydration mismatch.
- CSS vars shadcn di `app/globals.css` (`--primary`, `--popover`, dll.) + `tw-animate-css`.
- Project style di `components.json`: **new-york / slate** (bukan base-nova CLI).

## 9) Yang Sudah Aman

- Flow siswa: list → form kategori dropdown → live API → list aktif.
- Riwayat terpisah + icon History di header.
- CTA ajukan sticky di atas list (bukan di bawah).
- Tanpa attachment.
- Form cidera pakai primitive UI konsisten (Select, Textarea, Button, Label).
- Coach: list, recommend, faskes opsional, update status.
- i18n id/en untuk siswa + pelatih.
- Payload dan respons siswa divalidasi Zod; draft form dikelola Zustand.

## 10) Yang Belum / TODO

- Lengkapi live endpoint pelatih sebelum mengganti `COACH_INJURY_API_ENABLED`.
- Sync cross-device: localStorage hanya sama browser; API wajib untuk siswa↔pelatih nyata.
- Seed mock Andi/Bima `student_id` beda dari user login — di mock list siswa filter by `studentId`; laporan seed bisa “hilang” untuk user lain (expected).
- Notifikasi push / badge dock saat ada `pending` (belum).
- Admin web (di luar PWA) untuk oversight medis.
- QA: dropdown kategori di iOS Safari + Android Chrome; pastikan popover tidak tertutup dock.
- Pertimbangkan hapus badge `can_train` di kartu jika produk tidak lagi peduli field itu, atau biarkan derived dari severity.
- `CideraCard` lama (hospital browser dummy) mungkin masih ada path usang — audit apakah masih di-import selain `HospitalCard`.

## 11) Cara Lanjut (handoff)

```bash
# Dev
bun dev   # biasanya :3000 / :3001

# NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
```

QA cepat:

1. Login siswa → Lainnya → Cidera → Ajukan → pilih kategori dari dropdown → isi kronologi → Kirim.
2. Pastikan request POST hanya berisi `category` dan `detail`, lalu daftar otomatis refetch.
3. Buka Riwayat.
4. Login/role pelatih → `/pelatih/cidera` → isi rekomendasi + faskes → tandai recovering/recovered.
5. Kembali siswa: kartu aktif tampil rekomendasi + rujukan.

Reset mock: hapus key `ssb-injury-reports` di DevTools Application → Local Storage.

## 12) File Sentuh Sprint Ini

```
app/siswa/cidera/page.tsx
app/siswa/cidera/riwayat/page.tsx
app/pelatih/cidera/page.tsx
app/siswa/lainnya/page.tsx
app/siswa/dashboard/page.tsx          # entry/menu bila disentuh
app/globals.css                       # shadcn CSS vars + tw-animate
components/cards/CideraReportCard.tsx
components/cards/CideraCard.tsx
components/ui/{button,calendar,date-picker,input,label,popover,textarea,toggle,toggle-group}.tsx
lib/api/injuries/*
lib/i18n/dictionaries.ts
lib/i18n/dictionaries/student/cidera.ts
lib/i18n/dictionaries/coach/cedera.ts
package.json / bun.lock               # react-day-picker, date-fns, radix toggle*, tw-animate-css
```

---

> Visual: mobile PWA `bg-slate-50`, kartu `rounded-2xl`, CTA siswa slate-900, header pelatih `#0D47A1`. Signature kategori: card merah klinik. Jangan redesign aesthetic baru; ikuti pola izin + cidera yang ada. Mock = same-browser saja sampai API nyala.
