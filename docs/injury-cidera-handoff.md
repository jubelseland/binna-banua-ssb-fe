# Cedera / Injury — Audit & Handoff

**Tanggal:** 2026-09-08  
**Status:** UI + domain layer done (mock localStorage). Siap flip ke API Laravel.  
**Scope:** PWA Siswa — pengajuan cedera; PWA Pelatih — antrean + rekomendasi + status

---

## 1) Ringkas

Modul cidera berubah dari “pilih bagian tubuh → dummy rumah sakit → submit” menjadi **alur pengajuan medis**:

1. Siswa ajukan laporan (kategori → form → `pending`).
2. Pelatih lihat antrean, isi rekomendasi + opsional faskes, update status (`reviewed` / `recovering` / `recovered`).
3. Siswa lihat cidera aktif di list; riwayat di halaman terpisah; rekomendasi + rujukan muncul di kartu.

Data sementara **mock + `localStorage`** (`ssb-injury-reports`). Flag `INJURY_API_ENABLED = false` di service — flip ke `true` saat endpoint live.

Tidak ada upload lampiran/foto di flow cidera (sengaja dihapus). Form izin masih boleh punya surat.

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/cidera` | `app/siswa/cidera/page.tsx` | List aktif + CTA ajukan → kategori → form |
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
| `lib/api/injuries/injuries.service.ts` | Mock ↔ API switch (`INJURY_API_ENABLED`) |
| `lib/api/injuries/use-injuries.ts` | React Query hooks + invalidate `["injuries"]` |

### UI / kartu

| File | Peran |
|---|---|
| `components/cards/CideraReportCard.tsx` | Kartu laporan siswa (severity, can_train, status, rekomendasi, faskes) |
| `components/cards/CideraCard.tsx` | `HospitalCard` (rujukan) — masih dipakai di dalam report card |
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

Views di satu page (`list` | `category` | `form`):

1. **List** — sticky header + History → `/siswa/cidera/riwayat`; CTA **Ajukan Laporan Cedera** di atas; daftar **cidera aktif** (`status !== recovered`).
2. **Category** — grid 6 lokasi + card merah “Klinik & Laporan Medis” (signature visual).
3. **Form** — info sky banner, kartu tipe + Ubah, **Tanggal** (DatePicker shadcn), **Tingkat keluhan** (ToggleGroup ringan/sedang/berat), **Kronologi** (Textarea), submit.
   - **Status Latihan UI dihapus.** `can_train` di-derive: `severity === "ringan"`.

Setelah submit → toast → kembali list; report `status: pending`.

## 4) Alur Pelatih

Header navy `#0D47A1` (pola mirip izin).

- Stats: menunggu (`pending`) / sedang cidera (`reviewed|recovering`) / pulih (`recovered`).
- Tabs: semua | pending | active | recovered.
- Per kartu:
  - Textarea rekomendasi + Input nama/telepon faskes (opsional).
  - Simpan rekomendasi → status biasanya jadi `reviewed` (lihat mock).
  - Tombol update status → `recovering` / `recovered`.

## 5) Model Data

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

## 6) Kontrak API (target)

Flag: `lib/api/injuries/injuries.service.ts` → `INJURY_API_ENABLED`.

```
GET    /api/v1/pwa/student/injuries
POST   /api/v1/pwa/student/injuries
GET    /api/v1/pwa/coach/injuries
PATCH  /api/v1/pwa/coach/injuries/:id/recommend
PATCH  /api/v1/pwa/coach/injuries/:id/status
Auth: Bearer JWT (bb.access_token) via fetchApi requireAuth
```

**POST body (create)** — selaras `createInjuryPayloadSchema`:

```json
{
  "student_id": "...",
  "student_name": "...",
  "student_class": "KU-15",
  "student_avatar": "...",
  "category_id": "engkel",
  "occurred_on": "2026-09-08",
  "severity": "sedang",
  "description": "...",
  "can_train": false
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

Response shape yang diharapkan FE:

```ts
{ success: boolean, message?: string, data: InjuryReport | InjuryReport[] }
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

- Flow siswa: list → kategori → form → mock persist → list aktif.
- Riwayat terpisah + icon History di header.
- CTA ajukan sticky di atas list (bukan di bawah).
- Tanpa attachment.
- Form cidera pakai shadcn (DatePicker, ToggleGroup severity, Textarea, Button, Label).
- Coach: list, recommend, faskes opsional, update status.
- i18n id/en untuk siswa + pelatih.
- Domain siap flip API (schemas + service flag).

## 10) Yang Belum / TODO

- **Backend live:** implement 5 endpoint di atas; set `INJURY_API_ENABLED = true`.
- Sync cross-device: localStorage hanya sama browser; API wajib untuk siswa↔pelatih nyata.
- Seed mock Andi/Bima `student_id` beda dari user login — di mock list siswa filter by `studentId`; laporan seed bisa “hilang” untuk user lain (expected).
- Notifikasi push / badge dock saat ada `pending` (belum).
- Admin web (di luar PWA) untuk oversight medis.
- QA: form DatePicker di iOS Safari + Android Chrome; pastikan popover tidak tertutup dock.
- Pertimbangkan hapus badge `can_train` di kartu jika produk tidak lagi peduli field itu, atau biarkan derived dari severity.
- `CideraCard` lama (hospital browser dummy) mungkin masih ada path usang — audit apakah masih di-import selain `HospitalCard`.

## 11) Cara Lanjut (handoff)

```bash
# Dev
bun dev   # biasanya :3000 / :3001

# Flip API
# lib/api/injuries/injuries.service.ts → INJURY_API_ENABLED = true
# NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
```

QA cepat (mock):

1. Login siswa → Lainnya → Cidera → Ajukan → pilih lokasi → isi tanggal/severity/kronologi → Kirim.
2. Refresh: laporan masih ada (localStorage).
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
