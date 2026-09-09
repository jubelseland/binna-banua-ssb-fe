import type { MerchProduct } from "@/lib/data/merchandise";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import {
  getProductStock,
  pickLocalized,
  resolveProductImage,
} from "@/lib/api/marketplace/marketplace.catalog";
import type {
  MarketplaceCategory,
  MarketplaceProduct,
  MarketplaceVariant,
  MarketplaceVariantSize,
} from "@/lib/api/marketplace/marketplace.schemas";

const VARIANT_COLORS = [
  "#0f172a",
  "#dc2626",
  "#8fb5a6",
  "#1e3a8a",
  "#facc15",
  "#334155",
  "#ffffff",
];

export type ProductVariantView = {
  id: string;
  name: string;
  color: string;
  image: string;
  sizes: MarketplaceVariantSize[];
};

export type ProductView = {
  card: MerchProduct;
  categoryId: string;
  variants: ProductVariantView[];
};

export function colorFromLabel(label: string) {
  let hash = 0;
  for (const char of label) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return VARIANT_COLORS[hash % VARIANT_COLORS.length];
}

function toVariantView(variant: MarketplaceVariant, fallbackImage: string): ProductVariantView {
  const name = variant.name?.trim() || "Variant";
  return {
    id: variant.id,
    name,
    color: colorFromLabel(name),
    image: resolveProductImage(variant.image_path) || fallbackImage,
    sizes: variant.sizes.filter((size) => size.is_active !== false),
  };
}

export function toProductView(
  product: MarketplaceProduct,
  lang: LanguageCode = "id",
): ProductView {
  const name = pickLocalized(product.name, lang) || "Merchandise";
  const category = pickLocalized(product.category?.name, lang) || "Store";
  const image = resolveProductImage(product.image_path);
  const variants = product.variants
    .filter((variant) => variant.is_active !== false)
    .map((variant) => toVariantView(variant, image));
  const sizes = [...new Set(variants.flatMap((variant) => variant.sizes.map((size) => size.size)))];
  const colors = variants.map((variant) => variant.color);

  return {
    categoryId: product.marketplace_category_id || product.category?.id || "",
    variants,
    card: {
      id: product.id,
      name,
      shortName: name,
      price: product.price,
      image,
      category,
      rating: 0,
      reviews: 0,
      sizes,
      colors: colors.length ? colors : ["#0f172a"],
      description: pickLocalized(product.description, lang),
      badge: category,
      inStock: getProductStock(product) > 0,
    },
  };
}

export function toCardProduct(product: MarketplaceProduct, lang: LanguageCode = "id") {
  return toProductView(product, lang).card;
}

export function toCategoryPills(
  categories: MarketplaceCategory[],
  lang: LanguageCode,
  allLabel: string,
) {
  return [
    { id: "all", label: allLabel },
    ...categories.map((category) => ({
      id: category.id,
      label: pickLocalized(category.name, lang) || "Kategori",
    })),
  ];
}

export function selectedSizePrice(
  variants: ProductVariantView[],
  variantIndex: number,
  size: string | null,
  fallback: number,
) {
  const variant = variants[variantIndex];
  const match = variant?.sizes.find((item) => item.size === size);
  return match?.price ?? fallback;
}
