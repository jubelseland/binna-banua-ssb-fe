# Pembayaran Siswa — Handoff UI

**Terakhir diperbarui:** 17 September 2026  
**Route:** `/siswa/pembayaran`  
**Status:** Live API + UI checkout wallet, list tagihan, invoice, kwitansi, dan filter

Handoff lama (mock icon/API flag) ada di `docs/payment/pembayaran-handoff.md`. Dokumen ini menggantikan bagian UI siswa yang berlaku sekarang.

## Ringkasan

Halaman pembayaran siswa punya tiga view di satu route:

1. **List** — tab Tagihan + Riwayat
2. **Checkout** — pilih metode di wallet 3D (QRIS / VA / tunai)
3. **Instruksi** — QRIS, nomor VA, atau arahan tunai

Tagihan aktif, riwayat, invoice belum lunas, dan kwitansi lunas memakai bahasa visual yang sama: biru pekat, kartu kaca, list putih ramping tanpa halo border.

## Alur

1. Dashboard → `/siswa/pembayaran`.
2. Tab **Tagihan**: summary total + daftar outstanding, diurut jatuh tempo terdekat.
3. Tap baris → checkout wallet. Pilih QRIS / Virtual Account / Uang Tunai.
4. **Lihat invoice** membuka sheet dokumen belum dibayar (stempel BELUM DIBAYAR).
5. Lanjut → instruksi bayar. Cek status sampai lunas, lalu pindah ke Riwayat.
6. Tab **Riwayat**: tap baris → sheet kwitansi native, lalu unduh.
7. Tombol filter di kanan tab: jenis tagihan, rentang tanggal shadcn, chip jatuh tempo.

Back di checkout/instruksi mundur view. Back di list ke dashboard.

## File

| Path | Peran |
|---|---|
| `app/siswa/pembayaran/page.tsx` | Shell: tab swipe, filter state, view checkout/instruksi |
| `app/siswa/pembayaran/_utils/use-student-payment-page.ts` | Query bills/summary/history/methods, create attempt |
| `app/siswa/pembayaran/_utils/filter-payments.ts` | Filter list + sort due date |
| `app/siswa/pembayaran/_utils/use-count-up.ts` | Animasi nominal |
| `app/siswa/pembayaran/_components/payment-header.tsx` | Judul, tab, tombol filter |
| `app/siswa/pembayaran/_components/bills-summary-card.tsx` | Hero biru + kartu kaca CC |
| `app/siswa/pembayaran/_components/bills-summary-card.module.css` | Gradien, vignette tepi, foil kartu |
| `app/siswa/pembayaran/_components/pending-bills-panel.tsx` | Summary + list outstanding |
| `app/siswa/pembayaran/_components/pending-bill-card.tsx` | Baris tagihan |
| `app/siswa/pembayaran/_components/history-payments-panel.tsx` | List lunas |
| `app/siswa/pembayaran/_components/history-payment-card.tsx` | Baris riwayat → buka kwitansi |
| `app/siswa/pembayaran/_components/bills-filter-sheet.tsx` | Bottom sheet filter |
| `app/siswa/pembayaran/_components/checkout-view.tsx` | Wallet + daftar metode |
| `app/siswa/pembayaran/_components/checkout-wallet.module.css` | Saku, jahitan, stack kartu, lip |
| `app/siswa/pembayaran/_components/invoice-sheet.tsx` | Invoice belum dibayar |
| `app/siswa/pembayaran/_components/instruction-view.tsx` | Instruksi QRIS / VA / tunai |
| `app/siswa/pembayaran/_components/receipt-sheet.tsx` | Preview kwitansi + unduh |
| `components/ui/date-picker.tsx` | `DatePicker` + `DateRangePicker` (Calendar `mode="range"`) |
| `lib/api/payments/payments.service.ts` | GET bills/methods, POST attempt `payment_method_id` |
| `lib/api/payments/payments.catalog.ts` | `formatIdr`, tanggal, copy metode, invoice/nota HTML |
| `lib/i18n/dictionaries/student/pembayaran.ts` | Copy `student_spp_*` (id/en) |
| `store/payment-ui-store.ts` | `view`, tab, bill terpilih, channel, receipt id |

Metode checkout diambil dari `GET /pwa/student/payment-methods` (`code` + UUID). POST attempt mengirim `payment_method_id`, bukan `channel`.

```
GET  /api/v1/pwa/student/payment-methods
POST /api/v1/pwa/student/bills/{billId}/payment-attempts
     { amount, payment_method_id }
```

Daftar metode di wallet mengikuti `sort_order` API (`cash`, `transfer`, `qris`, `va`). Copy/ikon tetap dari catalog berdasarkan `code`.

## UI yang harus dipertahankan

### Summary list

- Gradien biru senada wallet, tepi lebih pekat (bukan hero merah lama).
- Dua kartu kaca di kanan: belakang cukup magnetic stripe; depan chip, NFC, PAN, valid thru, pita tanda tangan **Bina Mulia**.
- Jangan numpuk field. Kartu belakang tidak boleh tembus tulisan ke kartu depan.
- Tepi tiap foil gelap (vignette), tetap kaca.

### List tagihan & riwayat

- Kontainer putih rounded, **tanpa** border `slate-100` (halo itu kelihatan seperti bayangan).
- Baris ramping: ikon 36px, judul, meta, nominal.
- Tagihan: `Jatuh Tempo 30 Sep · 13 hari lagi`.
- Riwayat: tanggal · metode · Lunas.
- Default sort tagihan: due terdekat (termasuk lewat tempo dulu).

### Checkout wallet

- Pocket 3D, lip lipatan, jahitan hanya atas & bawah (bukan samping).
- Stack kartu = jumlah metode.
- Ganti metode: kartu lama turun, kartu baru naik.
- Due date pakai label **Jatuh Tempo** + ikon kalender.

### Invoice & kwitansi

- Invoice unpaid: dokumen native di BottomSheet, tombol cetak/simpan satu.
- Kwitansi history: header biru pekat + logo + chip Lunas, bukan blok `#0f172a` datar. Count-up nominal setiap kali sheet dibuka.

## Filter

Tombol `SlidersHorizontal` di kanan SegmentedTabs. Aktif → tombol gelap + titik.

| Kontrol | Tagihan | Riwayat |
|---|---|---|
| Chip jatuh tempo | Semua / **H-7** / Lewat tempo | disembunyikan |
| Jenis tagihan | chip dari `bill_type` | sama |
| Rentang tanggal | `due_date` | `paid_at` |

- **H-7** (ID) / **D-7** (EN): due dari hari ini sampai 7 hari ke depan (`0 <= daysLeft <= 7`).
- Range: satu `DateRangePicker` shadcn. Kalender **jangan auto-close** setelah tanggal kedua; tutup lewat klik luar atau Terapkan.
- Summary total **tidak** ikut ter-filter (tetap total outstanding semua).
- Tab count juga unfiltered.

State filter hidup di `page.tsx`, bukan Zustand.

## Count-up

Jalan ~900ms, hormati `prefers-reduced-motion`.

| Tempat | Count-up |
|---|---|
| Summary tagihan | ya, replay saat balik ke tab Tagihan |
| Baris list tagihan / riwayat | tidak |
| Nominal wallet checkout | ya |
| Nominal instruksi | ya |
| Nominal kwitansi history | ya, replay tiap buka sheet |

## i18n penting

Keys baru filter: `student_spp_filter_*`.

- `student_spp_filter_due_week`: `"H-7"` (id), `"D-7"` (en)
- `student_spp_filter_date_placeholder`: satu field range, bukan dari/sampai terpisah

## QA cepat

1. Login siswa → `/siswa/pembayaran`.
2. Summary biru, kartu kaca rapi, tepi gelap, count-up hanya di total.
3. List tidak gemuk, tidak ada halo abu di sudut rounded.
4. Bayar → wallet menampilkan metode dari API (Tunai, Transfer Bank, QRIS, VA), kartu stack sesuai jumlah metode.
5. Lihat invoice → sheet unpaid, satu tombol cetak.
6. Lanjut → instruksi sesuai metode.
7. Riwayat → buka kwitansi, nominal count-up, unduh.
8. Filter: chip **H-7**, range kalender tetap terbuka saat pilih, Terapkan menutup sheet.
9. Ganti bahasa EN: chip jadi **D-7**.

## Yang tidak diubah di handoff ini

- Kontrak API bills/attempts/receipt tetap di `lib/api/payments/*`.
- Dashboard siswa, PWA shell, dock.
- Handoff mock lama di `docs/payment/pembayaran-handoff.md` (ikon Lucide / flag mock) — historis.

```bash
bun dev --port=3001
```
