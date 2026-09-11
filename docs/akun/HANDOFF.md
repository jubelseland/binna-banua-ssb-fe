# Akun Siswa — Technical Handoff

**Terakhir diperbarui:** 11 September 2026  
**Scope:** PWA siswa `/siswa/dashboard/akun`  
**Status:** UI akun sudah dirapikan; upload dokumen masih draft lokal dan belum terhubung ke API.

## Ringkasan

Halaman akun siswa sebelumnya menampung projection data, fallback guardian, state modal, upload foto, navigasi, dan seluruh JSX dalam satu file besar. Sekarang route page menjadi komposisi tipis dan tanggung jawab UI/data lokal dipisah berdasarkan fitur.

Flow akun saat ini:

1. Siswa membuka `/siswa/dashboard/akun`.
2. Tombol back memakai navigasi hierarkis deterministic ke `/siswa/dashboard`.
3. Tab `Data Pribadi` menampilkan statistik, biodata, kontak, dan dokumen.
4. Tab `Data Orang Tua` menampilkan data ayah/ibu/wali.
5. Tambah dokumen membuka `BottomSheet` shared, bukan modal centered dengan scrollbar.
6. Upload dokumen berjalan dalam tiga step: region → kategori → detail/file.
7. Dokumen baru hanya masuk state halaman sebagai draft sementara. Tidak ada request upload ke server.

## Struktur file

```text
docs/akun/HANDOFF.md

app/siswa/dashboard/akun/
├── page.tsx
├── _components/
│   ├── account-card.tsx
│   ├── account-header.tsx
│   ├── account-settings.tsx
│   ├── contact-card.tsx
│   ├── document-upload-sheet.tsx
│   ├── documents-card.tsx
│   ├── guardian-card.tsx
│   ├── personal-data-card.tsx
│   └── stats-card.tsx
└── _utils/
    ├── documents.ts
    └── student-account-view.ts

components/ui/bottom-sheet.tsx
lib/nav/section-back.ts
lib/nav/use-section-back.ts
lib/api/students/
lib/i18n/dictionaries/student/profile.ts
```

### Batas ownership

- `_components` hanya berisi komponen visual dan interaksi yang spesifik untuk akun siswa.
- `_utils` berisi normalisasi view-model akun dan katalog dokumen yang hanya dipakai flow akun.
- `page.tsx` memegang state orchestration: tab aktif, modal edit, preview foto, dan draft dokumen.
- `lib/nav` memegang aturan back lintas section.
- `lib/api/students` tetap menjadi tempat schema, service, dan hook transport API.
- Jangan memindahkan state UI akun ke `lib` kecuali benar-benar dipakai lintas halaman.
- Jangan memasukkan interface upload UI yang memiliki `File` ke API schema. Saat backend tersedia, buat transport schema terpisah di `lib/api/students`.

## Navigasi back

Route akun memakai:

```ts
const { goBack } = useSectionBack();
```

Mapping yang berlaku di `lib/nav/section-back.ts`:

```text
/siswa/dashboard/akun → /siswa/dashboard
```

Implementasi memakai `router.push(href)`, bukan `router.back()`. Tujuannya supaya tombol tidak tergantung pada history browser, tidak kembali ke halaman login/halaman eksternal, dan tidak macet ketika akun dibuka melalui deep link atau refresh.

Jika nanti dibuat subhalaman akun, tambahkan mapping exact/prefix di `section-back.ts` sebelum memakai tombol yang sama.

## Upload dokumen: keputusan UX

### Kenapa region dipilih lebih dulu

`Indonesia` dan `Internasional` di sini berarti **sistem dokumen yang dipakai**, bukan kewarganegaraan siswa. Region hanya membantu menampilkan istilah yang familiar tanpa mencampur KTP, KK, passport, dan family register dalam satu daftar besar.

### Urutan flow

```text
Pilih region
    ↓
Pilih jenis dokumen
    ↓
Isi nama + negara penerbit + pilih file
    ↓
Simpan sebagai draft sementara
```

`DocumentUploadSheet` menggunakan `components/ui/bottom-sheet.tsx` yang sudah menjadi primitive shared. Tidak ada `overflow-y-auto`, tidak ada scroll container internal, dan tidak ada sticky footer yang membuat isi terpotong oleh area scroll. Konten dipecah menjadi beberapa step pendek agar tetap nyaman di viewport mobile.

Bottom sheet juga mendukung:

- tombol close dari primitive shared;
- tombol back antar-step;
- drag handle untuk swipe down;
- tombol Escape;
- focus-visible state pada kontrol utama;
- reduced-motion class pada transisi lokal.

### Katalog kategori

Nilai internal saat ini:

```ts
type StudentDocumentRegion = "indonesia" | "international";
type StudentDocumentCategory =
  | "identity"
  | "birth"
  | "family"
  | "address"
  | "other";
```

Indonesia:

1. `KTP / KIA`
2. `Kartu Keluarga (KK)`
3. `Akta kelahiran`
4. `Bukti alamat`
5. `Dokumen lain`

Internasional:

1. `Passport / national ID`
2. `Birth certificate`
3. `Family / guardian proof`
4. `Proof of address`
5. `Other official document`

Nama kategori, deskripsi, dan copy region memiliki versi Indonesia/English di `lib/i18n/dictionaries/student/profile.ts` atau katalog lokal `app/siswa/dashboard/akun/_utils/documents.ts` sesuai ownership-nya.

### Data dan validasi UI saat ini

Draft lokal berbentuk:

```ts
interface StudentDocumentDraft {
  id: string;
  region: StudentDocumentRegion;
  category: StudentDocumentCategory;
  label: string;
  issuingCountry: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  file: File;
}
```

Aturan UI:

- negara penerbit wajib diisi saat menyimpan;
- region Indonesia mengisi default `Indonesia`, tetapi tetap bisa diedit;
- nama dokumen otomatis mengikuti kategori dan dapat diedit;
- file yang diterima: PDF, JPG, PNG;
- batas ukuran: 10 MB;
- validasi memeriksa MIME type dan extension karena beberapa browser/mobile bisa mengirim MIME kosong atau generik;
- draft hilang ketika halaman di-refresh atau unmount karena belum ada persistence.

Kartu dokumen di halaman utama hanya menampilkan daftar draft yang sudah ditambahkan. Banner penjelasan kategori sudah dihapus agar halaman akun tidak penuh informasi sekunder.

## Kontrak backend yang perlu disepakati

Belum ada endpoint dokumen di `lib/api/students`. Jangan mengganti draft lokal menjadi `FormData` request sebelum kontrak dengan backend/official disepakati.

Kontrak minimal yang disarankan:

### Request

Gunakan salah satu pola berikut:

1. multipart upload langsung ke endpoint siswa; atau
2. presigned upload lalu endpoint metadata dokumen.

Metadata yang perlu dipertahankan:

```text
region             indonesia | international
category           identity | birth | family | address | other
label              nama yang terlihat oleh official
issuing_country    ISO country code atau nilai yang disepakati
```

Jangan mengandalkan `label` sebagai satu-satunya klasifikasi. `category` harus tetap menjadi nilai machine-readable agar dashboard official/admin dapat memfilter dokumen.

### Response

Response server idealnya mengembalikan:

```text
id
region
category
label
issuing_country
original_filename
mime_type
size
status             pending | approved | rejected
rejection_reason   nullable
uploaded_at
download_url       signed/private URL atau endpoint download terproteksi
```

Status dokumen sebaiknya dimiliki server, bukan dibuat dari state UI. UI siswa nantinya dapat menampilkan `Menunggu review`, `Disetujui`, atau `Perlu diperbaiki`.

### Security dan privacy

Dokumen seperti KTP, KK, akta, passport, dan national ID berisi PII. Backend perlu:

- validasi MIME, extension, dan ukuran di server;
- menyimpan file di private storage;
- authorization berdasarkan student/guardian yang sedang login;
- signed URL atau endpoint download terproteksi;
- nama file server-side yang tidak memakai input mentah pengguna;
- validasi antivirus/content bila tersedia;
- audit siapa yang upload, review, dan mengunduh;
- tidak mengembalikan URL storage permanen ke client.

## Rencana integrasi API berikutnya

Saat endpoint tersedia:

1. Tambahkan `students.documents.schemas.ts` di `lib/api/students`.
2. Pisahkan type transport server dari `StudentDocumentDraft` yang memiliki `File`.
3. Tambahkan method service untuk list/upload/delete atau presigned flow.
4. Tambahkan hook React Query dan query key dokumen siswa.
5. Ganti `documents` state lokal di `page.tsx` dengan query server.
6. Pertahankan `DocumentUploadSheet` sebagai UI; ubah `onAdd` menjadi callback mutation/upload.
7. Tambahkan loading, retry, status review, rejected reason, dan empty/error state.
8. Hapus copy “draft sementara” setelah upload benar-benar terkirim.

## QA checklist

### Akun dan navigasi

- Login siswa lalu buka `/siswa/dashboard/akun`.
- Klik back; tujuan harus `/siswa/dashboard`.
- Buka route langsung atau refresh, lalu klik back; tidak boleh bergantung pada history.
- Tab pribadi dan orang tua tetap bisa berpindah.
- Edit foto, biodata, guardian, language, dan logout tidak regress.

### Bottom sheet

- Buka `Tambah` dari kartu dokumen.
- Step pertama hanya menampilkan pilihan Indonesia/Internasional.
- Pilih Indonesia; kategori KTP/KIA, KK, akta terlihat.
- Pilih Internasional; kategori passport/national ID dan birth certificate terlihat.
- Back dari kategori kembali ke region.
- Back dari detail kembali ke kategori.
- Close, drag down, dan Escape menutup sheet.
- Tidak ada `overflow-y-auto` atau scrollbar internal.
- Cek viewport mobile pendek dan landscape; tidak ada konten penting yang tertutup.

### Upload

- Simpan tanpa file → error yang jelas.
- Simpan tanpa negara penerbit → error yang jelas.
- File PDF/JPG/PNG valid → masuk daftar draft.
- Extension valid dengan MIME kosong → tetap diterima.
- File tipe lain atau lebih dari 10 MB → ditolak.
- Refresh halaman → draft hilang; ini masih perilaku yang diharapkan sebelum API/persistence tersedia.
- Toggle Indonesia/English → heading, step label, kategori, error, dan CTA ikut berubah.

## Verifikasi terakhir

- ESLint area akun: pass.
- `git diff --check`: pass.
- `GET http://localhost:3000/siswa/dashboard/akun`: HTTP 200.
- `npm run build`: proses compile berhasil, tetapi typecheck project masih gagal pada error lama di `lib/api/marketplace/marketplace.service.ts` (`marketplaceFavoriteListResponseSchema`) dan nullability di `lib/api/marketplace/use-marketplace.ts`.

## Catatan penting

- Handoff ini mendokumentasikan UI yang sudah ada, bukan kontrak API yang sudah live.
- Jangan menganggap draft lokal sebagai upload berhasil.
- Jangan memindahkan `StudentDocumentDraft` ke `lib/types.ts`; saat transport API disepakati, buat schema/domain type di `lib/api/students`.
- Existing changes di area akun dipertahankan; tidak ada commit otomatis yang dibuat oleh handoff ini.
