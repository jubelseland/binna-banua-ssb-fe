# Marketplace / Store Siswa — Handoff

**Tanggal:** 2026-09-10  
**Status:** Live API (catalog, cart, favorites, orders). QRIS **statis** — itu scope yang diminta, bukan sisa kerja.  
**Scope:** PWA Siswa — SSB Store (`/siswa/merchandise` + keranjang + pembayaran).  
**Kontrak:** Bruno **SIMS SSB API → 90 Shared PWA → 03 Marketplace**.

---

## 1) Ringkas

Store siswa sudah hit Laravel. Listing, detail, favorit, keranjang, checkout, riwayat pesanan, dan halaman QRIS jalan di API live.

Pembayaran **bukan** gateway (Midtrans/Xendit). Alur yang disepakati:

1. Checkout → `POST /orders`.
2. Halaman pembayaran tampil **QRIS merchant statis** (tidak membawa nominal).
3. Siswa scan, **ketik nominal persis**, tunggu admin cek.
4. Status `completed` → lunas. Selain `cancelled` → menunggu. Polling 8 detik.

Foto QR diambil dari `GET /pwa/marketplace/qris` (`data.photo_qris`, signed URL ~600s). Kalau kosong/gagal, fallback `/images/merchandise/qris-static.svg`. **Jangan** anggap QR dinamis / auto-detect bayar sebagai bug.

Auth: `Authorization: Bearer` JWT Laravel (`bb.access_token`) via `fetchApi`. Bukan NextAuth.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/merchandise` | `app/siswa/merchandise/page.tsx` | Listing, search 550ms, kategori, filter harga, badge favorit/cart/pesanan menunggu |
| `/siswa/merchandise/:id` | `app/siswa/merchandise/[id]/page.tsx` | Detail: varian, ukuran, qty, deskripsi accordion, add / buy |
| `/siswa/merchandise/favorit` | `app/siswa/merchandise/favorit/page.tsx` | Wishlist dari API |
| `/siswa/merchandise/pesanan` | `app/siswa/merchandise/pesanan/page.tsx` | Riwayat pesanan sendiri; tap → halaman bayar |
| `/siswa/merchandise/pembayaran/:orderId` | `app/siswa/merchandise/pembayaran/[orderId]/page.tsx` | QRIS statis + ringkasan + batal + polling status |
| `/siswa/keranjang` | `app/siswa/keranjang/page.tsx` | Cart live, stepper, checkout → order → clear cart |

Sheet & grid:

| File | Peran |
|---|---|
| `app/siswa/merchandise/_components/add-to-cart-sheet.tsx` | Bottom sheet listing/favorit |
| `app/siswa/merchandise/_components/product-grid.tsx` | Grid 2 kolom |
| `app/siswa/merchandise/_components/order-photo-stack.tsx` | Thumbnail tumpuk di riwayat |
| `app/siswa/merchandise/_utils/product-view.ts` | Map API → view (varian, ALL_SIZE, harga/stok) |
| `app/siswa/merchandise/_utils/format-price.ts` | IDR vs USD `/ 16000` |
| `components/features/merchandise/product-image.tsx` | Foto + skeleton, ganti path tanpa bekas lama |
| `components/ui/image-skeleton.tsx` | Pulse overlay foto |
| `components/features/merchandise/product-card.tsx` | Kartu listing |
| `components/features/merchandise/category-pills.tsx` | Pills kategori |
| `components/features/merchandise/search-bar.tsx` | Search + buka filter |

`app/siswa/merchandise/_components/product-image.tsx` hanya re-export ke komponen di `components/features`.

---

## 3) Domain layer

| File | Peran |
|---|---|
| `lib/api/marketplace/marketplace.schemas.ts` | Zod `.passthrough()` — field extra Laravel aman |
| `lib/api/marketplace/marketplace.catalog.ts` | Resolver media, harga, stok, order/cart helpers, QRIS fallback |
| `lib/api/marketplace/marketplace.service.ts` | Live fetch + fallback path `/api/v1/...` lalu `/pwa/...` |
| `lib/api/marketplace/use-marketplace.ts` | React Query keys + hooks |
| `lib/api/marketplace/marketplace.mock.ts` | Dipakai hanya jika flag catalog/order `false` |

Flag di service:

```ts
MARKETPLACE_CATALOG_API_ENABLED = true
MARKETPLACE_ORDER_API_ENABLED = true
```

Favorites, cart, QRIS **selalu live** (tidak ada mock switch).

i18n: `lib/i18n/dictionaries/student/merchandise.ts` (`student_merch_*`, id+en). Wiring sudah di `dictionaries.ts`.

---

## 4) Kontrak API

Base: `NEXT_PUBLIC_API_BASE_URL` (staging: `https://staging-ssb.jubelse.com`).  
Service coba path berurutan: `/api/v1/pwa/marketplace/...` lalu `/pwa/marketplace/...`.

```
GET    /pwa/marketplace/categories
GET    /pwa/marketplace/products?q=&category_id=
GET    /pwa/marketplace/products/:id

GET    /pwa/marketplace/favorites
POST   /pwa/marketplace/products/:id/favorite
DELETE /pwa/marketplace/products/:id/favorite

GET    /pwa/marketplace/cart
POST   /pwa/marketplace/cart/items
PATCH  /pwa/marketplace/cart/items/:id
DELETE /pwa/marketplace/cart/items/:id
DELETE /pwa/marketplace/cart

POST   /pwa/marketplace/orders
GET    /pwa/marketplace/orders          # sudah milik user login — jangan filter buyer_user_id di FE
GET    /pwa/marketplace/orders/:id
POST   /pwa/marketplace/orders/:id/cancel

GET    /pwa/marketplace/qris            # foto QR merchant; signed URL ~600s
```

### Body cart / order

```ts
{
  product_id: string
  quantity: number
  variant_id?: string
  variant_size_id?: string
}
```

Checkout keranjang: map setiap item cart → payload di atas, `POST /orders`, lalu `DELETE /cart`, redirect `/siswa/merchandise/pembayaran/:orderId`.

Cart GET kadang `items: []` atau nested `product` / `variant` / `variant_size`. Helper di catalog (`getCartItemProductId`, `getCartItemVariantId`, `getCartItemSizeId`) cover alias `marketplace_*_id`.

### Toggle favorit

`useToggleMarketplaceFavorite({ productId, favorite })`  
`favorite: true` = **sudah** favorit → `DELETE`. `false` → `POST`.

List favorites bisa array product langsung atau `{ product }` — `unwrapFavorites` handle keduanya.

---

## 5) Model yang FE andalkan

```ts
Product { id, name: {id,en}|string, description?, image_path, price, stock_quantity, is_favorite, category, variants[] }
Variant { id, name, image_path, sizes[] }
Size    { id, size, price, stock_quantity }   // size bisa "L" atau "ALL_SIZE"
Order   { id, status, grand_total|total_amount|total, items|order_items, buyer_user_id }
OrderItem { unit_price_snapshot, quantity, product_name_snapshot, variant_name_snapshot, size_snapshot,
            product?, variant?, variant_size?: { variant?: { image_path, product? } } }
CartItem  { id, quantity, product?, variant?, variant_size?, marketplace_*_id aliases }
Qris      { photo_qris | qris_url | image_url | image_path }
```

`name` / `description` / kategori bilingual. Pakai `pickLocalized(value, lang)`.

Total order: `grand_total` → `total_amount` → `total` → sum `unit_price_snapshot × quantity`.

Status FE (`normalizeOrderStatus`):

| Phase | BE kira-kira | UI |
|---|---|---|
| `paid` | `completed`, `paid`, `success`, `confirm`, `settled` | lunas |
| `cancelled` | `cancelled`, `void`, `reject`, `expired` | batal |
| `waiting` | sisanya (`checkout`, `pending`, …) | Menunggu konfirmasi admin |

Jangan filter list order by `buyer_user_id` di client. Endpoint list-own sudah scoped.

---

## 6) Foto produk (penting)

Catalog sering **URL penuh** R2:

`https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev/marketplace-products/...`

Order item sering **path relatif**: `marketplace-products/...`

Resolver `resolveMarketplaceMediaUrl`:

1. `NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL` jika di-set
2. Origin yang “dipelajari” dari catalog (`rememberMarketplaceMediaFromProduct`)
3. Fallback host R2 di atas

`loadProductImage` coba: URL publik → `/api/pwa-media?path=` → `{api}/storage/` → `{api}/`. Blob object URL di-cache React Query 5 menit.

**Skeleton:** ganti `src` tanpa unmount bikin bekas foto lama. `ProductImage` reset `ready` tiap path baru, overlay `ImageSkeleton` sampai `onLoad`. `<img key={current} opacity-0>` sampai ready. Jangan overlay skeleton saat background refetch jika foto current sudah tampil.

QRIS **jangan** di-fetch sebagai blob Bearer. `img src` = signed `photo_qris` (atau SVG fallback). Hook refetch ~8 menit (`staleTime` 7 menit) karena signed URL ~600s.

---

## 7) Varian, ukuran, ALL_SIZE

`toProductView`:

- Ada varian aktif → opsi = varian (bukan opsi palsu “Utama”).
- Tidak ada varian → satu opsi `kind: "default"` (product saja).
- `ALL_SIZE` / `FREE_SIZE` / `ONE_SIZE` → UI tampil kit `XS–XXL` (+ ukuran extra). Checkout tetap kirim **id size ALL_SIZE** (`resolveOptionSize`), bukan id fiktif per XS/S/M.

Harga/stok mengikuti `variant_size` yang terpilih.

### UX bottom sheet (sengaja)

Setelah “Masukkan keranjang” sukses:

- `options.length > 1` → **modal tetap buka**, qty reset ke 1 (bisa pilih varian lain).
- Satu opsi → **tutup**.

Detail page tidak pakai sheet; add langsung, Buy Now → keranjang.

---

## 8) React Query

```ts
marketplaceQueryKeys = {
  categories, products(q, categoryId), product(id), image(path),
  orders, order(id), favorites, cart, qris
}
```

- `useMarketplaceOrder`: poll 8s + background selama `waiting`.
- `useCreateMarketplaceOrder`: invalidate orders + cart, seed cache order.
- `useAddMarketplaceCartItem`: set cache kalau response bawa cart, tetap invalidate.
- `useMarketplaceProduct`: placeholder dari cache list.

---

## 9) Alur bisnis

1. Siswa login JWT → `/siswa/merchandise`.
2. Search/kategori ke API; filter harga **client-side** dari span min–max varian.
3. Tap kartu → detail. Tap cart di kartu → sheet pilih varian/ukuran.
4. Heart → POST/DELETE favorite (bukan Zustand).
5. Sheet/detail → `POST /cart/items`.
6. Keranjang → qty PATCH, hapus DELETE, checkout `POST /orders` + `DELETE /cart`.
7. `/pembayaran/:id` → QR statis, salin nominal, ketik di e-wallet, tunggu admin.
8. Header store: icon `ReceiptText` → `/pesanan` (badge jumlah waiting). Heart → favorit. Cart → keranjang.

---

## 10) QRIS — scope sekarang (jangan “lengkapi” tanpa minta)

**In scope / sudah cukup:**

- Satu QR merchant untuk semua order.
- Copy tidak membawa amount → copy tulis “ketik nominal persis”.
- `GET /qris` untuk foto; fallback SVG.
- Admin konfirmasi di backend → status `completed`.
- Tombol batal `POST .../cancel`.

**Out of scope (bukan TODO sprint ini):**

- QR dinamis per-order / QRIS dengan amount embedded.
- Payment gateway, webhook auto-paid, VA, e-wallet deep link.
- Voucher / kupon (`BINNA10` lama sudah tidak dipakai; diskon keranjang = 0).

Kalau `GET /qris` 404, UI tetap aman karena fallback SVG.

---

## 11) Yang Belum / residual (bukan blocker)

- `store/cart-store.ts` + `store/wishlist-store.ts` **tidak dipakai UI**. Boleh hapus belakangan.
- `lib/data/merchandise.ts` masih type `MerchProduct` + dummy lama; listing live tidak baca array dummy.
- Beberapa toast listing/detail masih string ID hard-code (favorit, stok habis).
- Pagination/infinite scroll catalog belum ada.
- Multi-image carousel produk belum (satu `image_path` per product/varian).
- `npx tsc` punya error di file lain; merchandise bukan sumber utama.
- CORS localhost → staging sama modul lain: origin FE harus di-allow.

---

## 12) Visual (jangan redesign)

Mobile PWA `max-w-lg`, `bg-[#f8f7ff]`, kartu `rounded-[22-28px]`, `border-slate-100`, aksen `#4f46e5`, header `backdrop-blur`, `MobileDock`, `active:scale-[0.96-0.98]`. Listing stagger `translate-y-3` di kolom ganjil.

---

## 13) Cara lanjut

```bash
bun dev
# .env
NEXT_PUBLIC_API_MODE=staging
NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
# opsional, kalau order photo relatif tidak ketemu:
# NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL=https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev
```

QA:

1. Login siswa → Store: foto load (skeleton, bukan bekas lama saat ganti varian).
2. Produk 1 opsi → sheet tutup setelah add. Produk ≥2 varian → sheet tetap buka.
3. ALL_SIZE → pills XS–XXL, payload tetap `variant_size_id` ALL_SIZE.
4. Favorit persist antar device (API), bukan localStorage.
5. Keranjang qty/hapus → checkout → QR + nominal. Salin nominal. Status waiting.
6. Admin complete di BE → halaman bayar jadi lunas (max ~8s).
7. Riwayat `/pesanan` hanya punya user login; foto order (path relatif) muncul.
8. `en` harga ≈ IDR / 16000.

Chat berikutnya: attach `docs/merchandise-handoff.md`.

---

## 14) File sentuh sprint live

```
lib/api/marketplace/marketplace.schemas.ts
lib/api/marketplace/marketplace.catalog.ts
lib/api/marketplace/marketplace.service.ts
lib/api/marketplace/use-marketplace.ts
lib/api/marketplace/marketplace.mock.ts
lib/i18n/dictionaries/student/merchandise.ts
app/siswa/merchandise/page.tsx
app/siswa/merchandise/[id]/page.tsx
app/siswa/merchandise/favorit/page.tsx
app/siswa/merchandise/pesanan/page.tsx
app/siswa/merchandise/pembayaran/[orderId]/page.tsx
app/siswa/merchandise/_components/add-to-cart-sheet.tsx
app/siswa/merchandise/_components/product-grid.tsx
app/siswa/merchandise/_components/order-photo-stack.tsx
app/siswa/merchandise/_utils/product-view.ts
app/siswa/keranjang/page.tsx
components/features/merchandise/product-image.tsx
components/features/merchandise/product-card.tsx
components/ui/image-skeleton.tsx
docs/merchandise-handoff.md
```

Tidak menyentuh SPP (`/siswa/pembayaran`), cidera, scan QR, jadwal, tim.

---

> Prompt lanjut: Store siswa sudah live ke Bruno Marketplace. QRIS tetap statis (foto dari GET /qris atau SVG), admin yang complete. Jangan redesign. Jangan bikin gateway. Baca `docs/merchandise-handoff.md`. Handoff lain: `docs/pembayaran-handoff.md`, `docs/team-tim-handoff.md`.
