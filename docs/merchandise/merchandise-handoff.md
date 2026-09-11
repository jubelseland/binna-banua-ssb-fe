# Marketplace / Store Siswa — Handoff

**Tanggal:** 2026-09-11 (revisi terakhir)  
**Status:** Live API (catalog, cart, favorites, orders). QRIS **statis** — itu scope yang diminta, bukan sisa kerja.  
**Scope:** PWA Siswa — SSB Store (`/siswa/merchandise` + keranjang + pembayaran).  
**Kontrak:** Bruno **SIMS SSB API → 90 Shared PWA → 03 Marketplace**.

Chat berikutnya: attach **`docs/merchandise/merchandise-handoff.md`**.

---

## 0) Apa yang berubah 11 Sep (wajib baca)

Empat bug production yang sudah ditutup:

1. **Keranjang / riwayat skeleton abadi** — GET sukses, Zod gagal. Laravel kirim `null` (`variant`, `variant_size`, `marketplace_product_variant_id`, `size_snapshot`, …) dan harga string `"60000.00"`. Schema sekarang `.nullish()` + `moneySchema` terima string. `GET /orders` = **riwayat milik user login**.
2. **Checkout `Failed to fetch` + order kembar** — POST path pertama sukses, parse gagal, FE nembak path kedua → 2 order identik. Sekarang: HTTP 2xx **tidak** di-retry ke path lain. `DELETE /cart` gagal **tidak** nahan redirect ke pembayaran.
3. **Foto lama / kosong** — bukan karena belum `next/image`, bukan karena webp. FE dulu `fetch()` R2 publik + Bearer → CORS → coba URL cadangan satu-satu. Sekarang URL publik (`https://….r2.dev/…`) langsung `img src`. `next/image` **jangan** dipakai di sini (optimizer Next lebih lambat daripada CDN R2).
4. **Tombol back** — jangan `router.back()`. Hierarki: Store → dashboard; cart/favorit/riwayat/detail/bayar → Store. Helper: `lib/nav/section-back.ts` + `useSectionBack()`.

---

## 1) Ringkas

Store siswa sudah hit Laravel. Listing, detail, favorit, keranjang, checkout, riwayat, halaman QRIS live.

Pembayaran **bukan** gateway. Alur:

1. Checkout → `POST /orders`.
2. QRIS merchant **statis** (tidak bawa nominal).
3. Siswa scan, ketik nominal persis, tunggu admin.
4. `completed` → lunas. `cancelled` → batal. Sisanya (`pending`, `checkout`, …) → menunggu. Poll 8 detik.

Foto QR: `GET /pwa/marketplace/qris` (`data.photo_qris`, signed ~600s). Kosong/gagal → `/images/merchandise/qris-static.svg`.

Auth: `Authorization: Bearer` JWT (`bb.access_token`) via `fetchApi`. Bukan NextAuth.

---

## 2) Route & File

| Route | File | Back ke |
|---|---|---|
| `/siswa/merchandise` | `app/siswa/merchandise/page.tsx` | `/siswa/dashboard` |
| `/siswa/merchandise/:id` | `app/siswa/merchandise/[id]/page.tsx` | Store |
| `/siswa/merchandise/favorit` | `app/siswa/merchandise/favorit/page.tsx` | Store |
| `/siswa/merchandise/pesanan` | `app/siswa/merchandise/pesanan/page.tsx` | Store |
| `/siswa/merchandise/pembayaran/:orderId` | `app/siswa/merchandise/pembayaran/[orderId]/page.tsx` | Store |
| `/siswa/keranjang` | `app/siswa/keranjang/page.tsx` | Store |

Sheet & UI:

| File | Peran |
|---|---|
| `app/siswa/merchandise/_components/add-to-cart-sheet.tsx` | Sheet listing/favorit; ≥2 varian tetap buka setelah add |
| `app/siswa/merchandise/_components/product-grid.tsx` | Grid 2 kolom |
| `app/siswa/merchandise/_components/order-photo-stack.tsx` | Thumbnail tumpuk di riwayat |
| `app/siswa/merchandise/_utils/product-view.ts` | Map API → view (varian, ALL_SIZE) |
| `components/features/merchandise/product-image.tsx` | Foto + skeleton; `src` URL publik langsung |
| `components/ui/image-skeleton.tsx` | Pulse overlay sampai `onLoad` |
| `lib/nav/section-back.ts` | Map path → parent |
| `lib/nav/use-section-back.ts` | Hook `goBack` = `router.push(parent)` |

---

## 3) Domain layer

| File | Peran |
|---|---|
| `lib/api/marketplace/marketplace.schemas.ts` | Zod `.passthrough()` + **`.nullish()`** untuk id/objek yang Laravel kirim `null` |
| `lib/api/marketplace/marketplace.catalog.ts` | Resolver media, harga, stok, cart/order helpers |
| `lib/api/marketplace/marketplace.service.ts` | Live fetch; GET boleh coba path cadangan; **POST 2xx tidak diulang** |
| `lib/api/marketplace/use-marketplace.ts` | React Query; foto publik **tanpa** query blob |
| `lib/api/marketplace/marketplace.mock.ts` | Hanya jika flag catalog/order `false` |

```ts
MARKETPLACE_CATALOG_API_ENABLED = true
MARKETPLACE_ORDER_API_ENABLED = true
```

Favorites, cart, QRIS selalu live.

i18n: `lib/i18n/dictionaries/student/merchandise.ts` (`student_merch_*`).

---

## 4) Kontrak API

Base: `NEXT_PUBLIC_API_BASE_URL` (staging `https://staging-ssb.jubelse.com`).  
GET: coba `/api/v1/pwa/marketplace/...` lalu `/pwa/marketplace/...`.  
POST/PATCH/DELETE: kalau request **sampai 2xx**, parse di FE. Jangan POST ulang ke path kedua.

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
GET    /pwa/marketplace/orders              # list-own = riwayat. Jangan filter buyer_user_id di FE
GET    /pwa/marketplace/orders/:id
POST   /pwa/marketplace/orders/:id/cancel

GET    /pwa/marketplace/qris
```

### Body cart / order

```ts
{
  product_id: string
  quantity: number
  variant_id?: string        // omit kalau null (produk tanpa varian)
  variant_size_id?: string   // omit kalau null
}
```

Checkout: map item cart → payload itu, `POST /orders`, coba `DELETE /cart`, **selalu** `push /siswa/merchandise/pembayaran/:orderId` kalau `data.id` ada.

### Toggle favorit

`useToggleMarketplaceFavorite({ productId, favorite })`  
`favorite: true` = sudah favorit → `DELETE`. `false` → `POST`.

---

## 5) Null & uang (Laravel nyata)

Jangan anggap field nested selalu object. Contoh cart/order item:

```json
{
  "marketplace_product_variant_id": null,
  "marketplace_product_variant_size_id": null,
  "variant": null,
  "variant_size": null,
  "size_snapshot": null,
  "variant_name_snapshot": null,
  "unit_price_snapshot": "60000.00",
  "product": { "price": "60000.00", "image_path": "https://pub-….r2.dev/…" }
}
```

- ID opsional: `optionalIdSchema` = `idSchema.nullish()`.
- `product` / `variant` / `variant_size`: `.nullish()`.
- Uang: `moneySchema` terima `number | string`.
- List order: `data[]` + `order_items` (bukan selalu `items`). `getOrderItems()` cek `items` dulu lalu `order_items`.
- Salvage: `parseCartResponse` / `parseOrderList` / `parseOrderResponse` — satu item rusak tidak menggugurkan list.

Status FE (`normalizeOrderStatus`):

| Phase | BE | UI |
|---|---|---|
| `paid` | `completed`, `paid`, `success`, `confirm`, `settled` | Selesai |
| `cancelled` | `cancelled`, `void`, `reject`, `expired` | Batal |
| `waiting` | `pending`, `checkout`, lainnya | Menunggu |

---

## 6) Foto produk

Catalog **dan** order sekarang sering URL penuh R2:

`https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev/marketplace-products/….webp`

Path relatif tetap di-resolve:

1. `NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL`
2. Origin dipelajari dari catalog (`rememberMarketplaceMediaFromProduct`)
3. Fallback host R2 di atas

**Load:** `useMarketplaceProductImage` — kalau `http(s)` / `data:` / `blob:` / `/…` → `data = URL`, `isPending = false`. **Tidak** `fetch` blob + Bearer.

`loadProductImage` hanya fallback blob untuk path privat non-http.

`ProductImage`: skeleton sampai `onLoad`, `key={current}` supaya ganti varian tidak nyisa foto lama. `<img decoding="async">`.

**Jangan** `next/image` untuk merchandise: remote optimizer lewat Next; R2 sudah CDN.

QRIS: `img src` = signed `photo_qris` (bukan blob Bearer). Refetch ~8 menit.

---

## 7) Varian, ALL_SIZE, sheet

- Ada varian aktif → opsi = varian (bukan “Utama”).
- Tidak ada varian → `kind: "default"`. Cart tidak wajib tampil label “Utama”.
- `ALL_SIZE` / `FREE_SIZE` / `ONE_SIZE` → UI kit `XS–XXL`. Payload tetap **id size ALL_SIZE**.
- Sheet: `options.length > 1` tetap buka setelah add (qty → 1). Satu opsi → tutup.

---

## 8) Back button (PWA)

Jangan `router.back()`. `useSectionBack().goBack`.

- Root modul (Store, Notif, Absensi, …) → dashboard role.
- Nested (cart, favorit, pesanan, detail, bayar) → parent modul.
- Tim / Chat Admin → `/siswa/lainnya`.

File: `lib/nav/section-back.ts`. Sudah dipakai merchandise + beberapa halaman siswa/pelatih yang tadinya `router.back()`.

---

## 9) React Query

```ts
marketplaceQueryKeys = {
  categories, products(q, categoryId), product(id), image(path),
  orders, order(id), favorites, cart, qris
}
```

- `useMarketplaceOrder`: poll 8s selama `waiting`.
- `useCreateMarketplaceOrder`: invalidate orders + cart.
- `useMarketplaceProduct`: placeholder dari cache list.
- Foto publik tidak lewat query image.

Keranjang / pesanan: `isError` → tombol Coba lagi (bukan skeleton abadi / empty palsu).

---

## 10) Alur bisnis

1. Login JWT → Store.
2. Search/kategori API; filter harga client-side.
3. Kartu → detail. Ikon cart di kartu → sheet.
4. Heart → API favorite.
5. Add → `POST /cart/items`.
6. Keranjang → PATCH/DELETE → checkout `POST /orders`.
7. Bayar QR statis, salin nominal, admin complete.
8. Header: `ReceiptText` → `/pesanan` (badge waiting), Heart, Cart.

---

## 11) QRIS — jangan “lengkapi”

**Cukup:** satu QR merchant, ketik nominal, `GET /qris` + SVG fallback, admin `completed`, batal `POST cancel`.

**Bukan sprint ini:** QR dinamis, gateway, webhook auto-paid, VA, voucher.

---

## 12) Residual (bukan blocker)

- Zustand `store/cart-store.ts` + `wishlist-store.ts` tidak dipakai UI.
- `lib/data/merchandise.ts` hanya type `MerchProduct` + dummy lama.
- Toast listing/detail sebagian hard-code ID.
- Catalog belum pagination.
- Satu `image_path` per product/varian (bukan carousel).
- Order kembar dari bug 11 Sep di **data BE** — user batalin yang duplikat; FE tidak auto-merge.
- CORS localhost → staging: origin FE harus di-allow (modul lain sama).

---

## 13) Visual

`bg-[#f8f7ff]`, kartu `rounded-[22-28px]`, aksen `#4f46e5`, `max-w-lg`, dock. Jangan redesign.

---

## 14) Cara lanjut

```bash
bun dev
NEXT_PUBLIC_API_MODE=staging
NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
# opsional:
# NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL=https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev
```

QA:

1. Store: foto sepatu/celana/jersey muncul cepat (bukan skeleton lama). Ganti varian: skeleton, bukan bekas foto lama.
2. 1 opsi → sheet tutup. ≥2 varian → sheet tetap buka.
3. ALL_SIZE → pills XS–XXL, payload id ALL_SIZE.
4. Produk tanpa varian: cart GET `variant: null` tetap render.
5. Checkout 1x → 1 order (bukan 2). Lanjut halaman QR meski clear cart gagal.
6. `/pesanan` = list-own, status pending = Menunggu, foto dari `product.image_path` / variant.
7. Store back → dashboard. Cart/favorit/riwayat back → Store.
8. Admin complete → bayar jadi Selesai (≤8s).

---

## 15) File sentuh revisi 11 Sep

```
lib/api/marketplace/marketplace.schemas.ts
lib/api/marketplace/marketplace.catalog.ts
lib/api/marketplace/marketplace.service.ts
lib/api/marketplace/use-marketplace.ts
lib/nav/section-back.ts
lib/nav/use-section-back.ts
app/siswa/keranjang/page.tsx
app/siswa/merchandise/page.tsx
app/siswa/merchandise/[id]/page.tsx
app/siswa/merchandise/favorit/page.tsx
app/siswa/merchandise/pesanan/page.tsx
components/features/merchandise/product-image.tsx
docs/merchandise/merchandise-handoff.md
```

Plus halaman lain yang ganti `router.back()` → `useSectionBack` (scan-qr, tim, chat-admin, pengumuman, pelatih absensi/absen-masuk/roster).

Tidak menyentuh SPP (`/siswa/pembayaran`), cidera, jadwal.

---

> Prompt lanjut: Store siswa live ke Bruno Marketplace. QRIS tetap statis. Foto produk = URL R2 langsung, jangan blob Bearer, jangan next/image. Schema harus terima null + harga string. POST order 2xx jangan diulang. Back hierarki, bukan history. Baca `docs/merchandise/merchandise-handoff.md`.
