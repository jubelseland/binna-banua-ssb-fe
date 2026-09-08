# Merchandise — Audit & Handoff

**Tanggal:** 2026-09-06  
**Status:** UI done (mock), siap ganti ke API Laravel  
**Scope:** PWA Siswa — Store

---

## 1) Ringkas

Portal merchandise SSB Binna Banua: listing 2-kolom staggered, detail, keranjang, favorit. Mobile-first (`max-w-md`, `min-h-screen bg-white`). Semua masih mock (`lib/data/merchandise.ts`), belum hit API.

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/merchandise` | `app/siswa/merchandise/page.tsx` | Listing + search debounce 550ms + kategori + grid favorit-aware |
| `/siswa/merchandise/:id` | `app/siswa/merchandise/[id]/page.tsx` | Detail, pilih size/color/qty, deskripsi accordion, add/buy |
| `/siswa/merchandise/favorit` | `app/siswa/merchandise/favorit/page.tsx` | Wishlist grid, empty state, clear-all |
| `/siswa/keranjang` | `app/siswa/keranjang/page.tsx` | Cart qty stepper, subtotal/diskon/total, voucher, checkout mock |

## 3) Data Model (mock)

`lib/data/merchandise.ts`

```ts
type MerchCategory = "all" | "jersey" | "training" | "accessories" | "footwear"
interface MerchProduct {
  id, name, shortName, price, originalPrice?, image, category, rating, reviews,
  sizes: string[], colors: string[], description, badge?, inStock
}
MERCH_CATEGORIES[5], MERCH_PRODUCTS[10] (p1-p10, /j1.jpg–/j4.jpg loop), getProductById(id)
```

## 4) Store & State

- `store/cart-store.ts` — Zustand **tanpa persist** (in-memory). `CartItem{id,name,price,image,quantity}`. `addItem` merge by `id` +1, `updateQty` (≤0 hapus), `removeItem`, `clearCart`, `getTotalPrice/Items()`. **Catatan:** `size/color` belum masuk key, varian keliru merge.
- `store/wishlist-store.ts` — Zustand `persist:ssb-wishlist`. `{ids:string[], toggle, has, clear, count}`. Dipakai listing + detail (optimistic toast).
- `store/i18n-store.ts` — `persist:football-school-i18n`, `lang:id|en`, `t(key)`.
- Listing `filtered useMemo` client-side: `category` + `debouncedQ` terhadap `name/shortName/category` only.
- Detail: `selectedSize` (auto pick `sizes[1]||[0]`), `selectedColor`, `qty`, `expanded` deskripsi.

## 5) Komponen Kunci

- `components/features/merchandise/product-card.tsx` — variant `compact` (square, dipakai listing/favorit/related), `featured` (1.6), `default`. Badge fallback `category`, `HABIS` bila `!inStock`, rating `Star`, `ShoppingCart`+`Heart` (`stopPropagation`), `fmt` lang-aware `IDR` vs `USD/16000`, tombol compact `Add to Cart`/`Tambah` (lang).
- `components/features/merchandise/category-pills.tsx` — map `MERCH_CATEGORIES` + ikon `lucide`, `snap-x`, active `bg-white text-[#4f46e5] border-transparent` (tanpa border/shadow), inactive `bg-white border-slate-200`, `h-8 pl-1 pr-3 gap-1.5`.
- `components/features/merchandise/search-bar.tsx` — `h-11 rounded-full`, ikon `Search` kiri, `X` clear, `SlidersHorizontal` filter (baru `toast`).
- `components/ui/scramble-text.tsx` — scramble `requestAnimationFrame`, `CHARS` random → `revealCount = progress*len`, props `delay/duration/as`, `aria-label`.
- `lib/hooks/use-debounce.ts` — `550ms` di listing.
- Layout: `bg-[#f8f7ff]`, `rounded-[22-28px]`, `border-slate-100`, `backdrop-blur-xl` sticky header, `sonner` toast, `MobileDock`, grid staggered `translate-y-3` di `index%2===1`.

## 6) i18n

`lib/i18n/dictionaries/student/merchandise.ts` — 46 keys `id+en`:
`added/added_desc/exclusive/banner_desc/special_price/exclusive_badge`,
`cart_*`, `header_title/subtitle/wear_passion/category/see_all/search_placeholder/add_to_cart/no_product/reset_filter/new_arrivals/exclusive_collection/world_cup/*`,
`wishlist_*`. Detail/keranjang masih ada string hard-code (`Pilih ukuran`, `Masuk keranjang`, `My Cart`).

## 7) UI/UX Detail Penting

- Header Store: `SSB STORE` `bg-white/80 backdrop-blur-xl border-b`, `ScrambleText` stagger `0/180/380ms`, tombol `Heart` (wishlist badge) + `Cart` (`bg-[#0f172a]` + badge `bg-[#4f46e5]`).
- Listing: `SearchBar` `h-11`, `CategoryPills` fit-in `gap-1.5`, grid `grid-cols-2 gap-x-3 gap-y-4` + stagger.
- Card compact: image `aspect-square bg-[#f3f1ff]`, konten `px-3 pt-2.5 pb-3`, rating, price `text-sm font-bold text-slate-950`, tombol `h-8 flex-1 bg-[#4f46e5] + h-8 w-8 heart`.
- Detail: hero `aspect-[1.05] rounded-[24px] border-white` (tanpa Shop di gambar — harga hanya di deskripsi), blok harga: `price` bold + `original` `line-through` + badge `-X%` `bg-red-500` + `Hemat ...`, size pills `min-w-9 h-9 rounded-full`, deskripsi accordion `max-h 66→260px duration-300 + gradient fade` + `ChevronDown rotate-180`.

## 8) Alur Bisnis Saat Ini (mock)

1. User buka `/siswa/merchandise` → filter/search client → `ProductCard` 2-kolom.
2. Tap ❤ → `wishlist.toggle(id)` persist → badge header update.
3. Tap card → `/siswa/merchandise/:id` → pilih size/color/qty → `Add to Cart` loops `addItem` `qty` kali (tanpa size/color) → `sonner` → `Buy Now` push `/siswa/keranjang`.
4. Favorit page menampilkan `MERCH_PRODUCTS.filter(ids)`, empty CTA ke listing.
5. Keranjang `+/-` `updateQty`, `Trash`, `subtotal/discount/total` (voucher UI ada tapi logic client sederhana), checkout `toast → clearCart → push /siswa/merchandise`.

## 9) Yang Belum / TODO API

- Ganti mock: `GET /merchandise?category&q&page&limit`, `GET /merchandise/:id`, tambah `loading/error/skeleton`, pagination/infinite.
- Cart persist + backend `POST /cart` per user, komposit key `id+size+color`, validasi stok server.
- Checkout nyata `POST /orders` + payment gateway, pindah diskon `POST /coupons/validate` (hapus `BINNA10` hardcoded).
- Wishlist sync `POST /wishlist` opsional.
- Multi-image support (hero jadi carousel), `originalPrice` & `inStock` dari API.
- DRY: ekstrak `useFormatPrice(lang)` (duplikat 5×), i18n lengkapkan hard-code.
- Perbaiki toast stale `wishlistHas` closure di detail (cek sebelum toggle).

## 10) Cara Lanjut (handoff)

```bash
NEXT_PUBLIC_API_MODE=live
NEXT_PUBLIC_API_BASE_URL=https://api-kamu.id/v1
# FE tetap kirim Authorization: Bearer (JWT Laravel), tanpa NextAuth
```

- Ganti `lib/data/merchandise.ts` → `lib/api/merchandise/*` (service + hooks `useMerch`, `useMerchDetail`).
- Tambah `persist` di `cart-store` atau sync server saat `addItem`.
- Tambah `react-query` untuk merchandise (cache, retry).
- QA: ganti role (logout dulu), cek `en<->id`, cek `wishlist` persist, cek `cart` qty, cek deskripsi accordion, cek stagger tidak overlap.

## 11) File Sentuh Sprint Ini

`app/siswa/merchandise/page.tsx`, `app/siswa/merchandise/[id]/page.tsx`, `app/siswa/merchandise/favorit/page.tsx`, `app/siswa/keranjang/page.tsx`, `components/features/merchandise/product-card.tsx`, `category-pills.tsx`, `search-bar.tsx`, `components/ui/scramble-text.tsx`, `lib/data/merchandise.ts`, `lib/hooks/use-debounce.ts`, `store/cart-store.ts`, `store/wishlist-store.ts`, `lib/i18n/dictionaries/student/merchandise.ts`.

---

> Catatan konsisten: semua store pakai `zustand`, UI pakai `rounded-[22-24px]`, `bg-[#f8f7ff]`, `border-slate-100`, `text-slate-900`, aksen `#4f46e5`, animasi `duration-300 ease-[cubic-bezier]`, transisi `active:scale-[0.96-0.98]`.

