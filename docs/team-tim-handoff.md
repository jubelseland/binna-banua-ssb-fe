# Tim & Training / Skuad — Audit & Handoff

**Tanggal:** 2026-09-08  
**Status:** UI + domain layer done (mock in-memory). Siap flip ke API Laravel.  
**Scope:** PWA Siswa — 1 seat skuad, nama tim, pelatih, roster + highlight pemain yang login

---

## 1) Ringkas

Modul **Tim & Training** (`/siswa/tim`) tidak lagi pakai 2 tab (Tim Utama / Tim Training). Siswa punya **1 seat skuad** saja.

Yang tampil sekarang:

1. Banner amber: **nama tim** (fetched) + badge `age_class` + **nama pelatih**.
2. Daftar pemain 1 skuad.
3. Baris akun yang login dipin ke atas, kartu kuning, badge **Kamu**.
4. Kapten tetap badge merah **C**.

Data sementara **mock in-memory** (bukan localStorage — roster read-only). Flag `TEAM_API_ENABLED = false` di service — flip ke `true` saat endpoint live.

Tidak ada halaman pelatih untuk modul ini. Menu entry tetap label “Tim & Training” di Lainnya.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/tim` | `app/siswa/tim/page.tsx` | 1 seat skuad: banner tim/pelatih + roster |
| Entry siswa | `app/siswa/lainnya/page.tsx` | Menu “Tim & Training” → `/siswa/tim` |
| Label menu | `lib/i18n/dictionaries/student/dashboard.ts` | `dash_menu_team` |

### Domain layer

| File | Peran |
|---|---|
| `lib/api/teams/teams.schemas.ts` | Zod: coach, player, team, response |
| `lib/api/teams/teams.catalog.ts` | `getTeamCoachName/Role`, `isCurrentTeamPlayer`, `sortRosterWithCurrentFirst` |
| `lib/api/teams/teams.mock.ts` | Skuad dummy KU-15 + injeksi pemain login |
| `lib/api/teams/teams.service.ts` | Mock ↔ API switch (`TEAM_API_ENABLED`) |
| `lib/api/teams/use-teams.ts` | `useStudentTeam` + query key `["teams","mine",userId]` |

### UI / kartu

| File | Peran |
|---|---|
| `components/cards/TeamPlayerCard.tsx` | Kartu pemain; `isCurrent` → highlight + badge Kamu |

### i18n

| File | Peran |
|---|---|
| `lib/i18n/dictionaries/student/tim.ts` | Keys `student_team_*` |
| `lib/i18n/dictionaries.ts` | Wiring `studentTimDict` (sudah ada) |

Keys tab lama (`student_team_main`, `student_team_training`, dll.) **sudah dihapus**.

---

## 3) Alur Siswa

1. Lainnya → Tim & Training → `/siswa/tim`.
2. Loading: skeleton banner + 4 kartu.
3. Ada tim: banner nama + KU + pelatih; list roster (akun login di atas).
4. Tidak ada tim (`data: null`): empty state “belum terdaftar”.
5. Back: `router.back()`.

Highlight “kamu” dicocokkan berurutan:

1. `player.is_me === true` (backend / mock)
2. `player.id` atau `player.student_id` vs `user.id` / `profiles.student.id`
3. Nama (exact atau prefix: `"Imanda Siswa"` ↔ `"Imanda"`)

Fallback FE jika sesi kosong: `id: "siswa-local"`, `name: "Imanda"`.

Mock: kalau user login **tidak** ada di roster dummy, FE **menyisipkan** dia di atas (posisi Striker, nomor 17) supaya highlight selalu kelihatan di demo.

---

## 4) Model Data

```ts
TeamCoach {
  id?, name, role?, photo_url?
}

TeamPlayer {
  id, student_id?, name, position?, number?,
  is_captain, is_me, photo_url?
}

StudentTeam {
  id, name, age_class?, description?,
  coach?, coach_name?,   // coach.name menang vs coach_name
  players[]
}

Response: { success: boolean, message?: string, data: StudentTeam | null }
```

Mock default:

- Tim: **Binna Banua KU-15** (`age_class: "KU-15"`)
- Pelatih: **Budi Santosa** / Pelatih Kepala
- Roster 7 dummy (Andik kapten #10, …) + 1 baris user login jika belum ada

---

## 5) Kontrak API (target)

Flag: `lib/api/teams/teams.service.ts` → `TEAM_API_ENABLED`.

```
GET /api/v1/pwa/student/team
Auth: Bearer JWT (bb.access_token) via fetchApi requireAuth
```

Satu seat per siswa. `data` = tim + pelatih + roster, atau `null` jika belum assigned.

Contoh `data`:

```json
{
  "id": "team-ku15",
  "name": "Binna Banua KU-15",
  "age_class": "KU-15",
  "description": "Skuad resmi kamu untuk latihan harian dan kompetisi SSB.",
  "coach": {
    "id": "coach-budi",
    "name": "Budi Santosa",
    "role": "Pelatih Kepala",
    "photo_url": null
  },
  "coach_name": "Budi Santosa",
  "players": [
    {
      "id": "...",
      "student_id": "...",
      "name": "Imanda Siswa",
      "position": "Striker",
      "number": 17,
      "is_captain": false,
      "is_me": true,
      "photo_url": null
    }
  ]
}
```

Backend sebaiknya kirim `is_me: true` pada baris siswa login. FE tetap fallback match id/nama.

Schemas pakai `.passthrough()` — field extra dari Laravel tidak merusak parse.

---

## 6) React Query

```ts
teamQueryKeys = {
  all: ["teams"],
  mine: (userId) => ["teams", "mine", userId || "anon"],
}

useStudentTeam(currentUser?: { id?, name? })
```

Read-only (belum ada mutation). Mock delay 160ms supaya skeleton kelihatan.

---

## 7) Yang Sudah Aman

- Tab Tim Utama / Tim Training dihapus → 1 seat.
- Nama tim + age class dari data (bukan hardcoded “Skuad Utama”).
- Nama pelatih di banner (`coach.role · coach.name`).
- Highlight pemain login: pin atas, `bg-amber-50`, border amber, badge **Kamu**, nomor punggung amber.
- Empty + loading skeleton.
- i18n id/en.
- Domain siap flip API.

---

## 8) Yang Belum / TODO

- **Backend live:** `GET /api/v1/pwa/student/team`; set `TEAM_API_ENABLED = true`.
- Foto pemain / pelatih: schema sudah ada `photo_url`, UI sudah render jika ada; mock belum isi.
- Halaman pelatih (kelola roster) **tidak ada** di PWA ini.
- Multi-coach: schema 1 `coach` object. Kalau BE kirim array, perlu extend.
- `dash_menu_team` masih “Tim & Training” — ganti ke “Tim” kalau produk mau.
- QA: siswa tanpa skuad (`data: null`); siswa ada di roster vs disisipkan mock.

---

## 9) Cara Lanjut (handoff)

```bash
# Dev
bun dev --port=3001

# Flip API
# lib/api/teams/teams.service.ts → TEAM_API_ENABLED = true
# NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
```

QA cepat (mock):

1. Login siswa → Lainnya → Tim & Training.
2. Banner: **Binna Banua KU-15** + **Pelatih Kepala · Budi Santosa**.
3. Kartu pertama = user login, badge **Kamu**, bukan tab Tim Utama/Training.
4. Andik Vermansyah tetap badge **C**.

Modul berikutnya (sudah dikerjakan di chat terpisah): **Materi jadwal siswa** — `docs/materi-jadwal-handoff.md`.

---

## 10) File Sentuh Sprint Ini

```
app/siswa/tim/page.tsx
components/cards/TeamPlayerCard.tsx
lib/api/teams/teams.schemas.ts
lib/api/teams/teams.catalog.ts
lib/api/teams/teams.mock.ts
lib/api/teams/teams.service.ts
lib/api/teams/use-teams.ts
lib/i18n/dictionaries/student/tim.ts
docs/team-tim-handoff.md
```

Entry Lainnya / `dash_menu_team` **tidak diubah** (hanya route yang sudah ada).

---

> Visual: mobile PWA `bg-slate-50`, banner amber `from-amber-500 to-yellow-600`, kartu `rounded-2xl`. Jangan redesign aesthetic baru. Mock hanya in-memory sampai API nyala. Handoff modul lain: `docs/injury-cidera-handoff.md`, `docs/attendance-scan-handoff.md`, `docs/merchandise-handoff.md`.
