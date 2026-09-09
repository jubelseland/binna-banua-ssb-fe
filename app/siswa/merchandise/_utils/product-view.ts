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

export type ProductOptionView = {
  id: string;
  kind: "default" | "variant";
  name: string;
  image: string;
  imagePath: string | null;
  price: number;
  stock: number;
  sizes: MarketplaceVariantSize[];
};

export type ProductView = {
  card: MerchProduct;
  categoryId: string;
  options: ProductOptionView[];
};

function toVariantOption(
  variant: MarketplaceVariant,
  fallback: { image: string; price: number; stock: number },
): ProductOptionView {
  const name = variant.name?.trim() || "Variant";
  const sizes = variant.sizes.filter((size) => size.is_active !== false);
  const hasCustomSizes = sizes.length > 0;
  return {
    id: variant.id,
    kind: "variant",
    name,
    image: resolveProductImage(variant.image_path) || fallback.image,
    imagePath: variant.image_path?.trim() || null,
    price: hasCustomSizes ? (sizes[0]?.price ?? fallback.price) : fallback.price,
    stock: hasCustomSizes
      ? sizes.reduce((sum, size) => sum + (size.stock_quantity || 0), 0)
      : fallback.stock,
    sizes,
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
    .map((variant) =>
      toVariantOption(variant, {
        image,
        price: product.price,
        stock: product.stock_quantity ?? 0,
      }),
    );
  const options: ProductOptionView[] = [
    {
      id: `default:${product.id}`,
      kind: "default",
      name: lang === "en" ? "Default" : "Utama",
      image,
      imagePath: product.image_path?.trim() || null,
      price: product.price,
      stock: product.stock_quantity ?? 0,
      sizes: [],
    },
    ...variants,
  ];
  const sizes = [...new Set(variants.flatMap((option) => option.sizes.map((size) => size.size)))];

  return {
    categoryId: product.marketplace_category_id || product.category?.id || "",
    options,
    card: {
      id: product.id,
      name,
      shortName: name,
      price: product.price,
      image,
      imagePath: product.image_path?.trim() || null,
      category,
      rating: 0,
      reviews: 0,
      sizes,
      colors: [],
      description: pickLocalized(product.description, lang),
      badge: category,
      inStock: getProductStock(product) > 0,
      stockQuantity: product.stock_quantity ?? 0,
      hasVariants: variants.length > 0,
      variantCount: variants.length,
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

export function formatSizeLabel(size: string) {
  const compact = size.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (compact === "ALL_SIZE" || compact === "ALLSIZE" || compact === "FREE_SIZE") {
    return "All Size";
  }
  return size.trim();
}

export function defaultCartOptionIndex(options: ProductOptionView[]) {
  const variantIndex = options.findIndex((option) => option.kind === "variant");
  return variantIndex >= 0 ? variantIndex : 0;
}

export function selectedOptionPrice(option: ProductOptionView | undefined, size: string | null) {
  if (!option) return 0;
  if (option.kind === "default" || option.sizes.length === 0) return option.price;
  const match = option.sizes.find((item) => item.size === size);
  return match?.price ?? option.sizes[0]?.price ?? option.price;
}

export function selectedOptionStock(option: ProductOptionView | undefined, size: string | null) {
  if (!option) return 0;
  if (option.kind === "default" || option.sizes.length === 0) return option.stock;
  const match = option.sizes.find((item) => item.size === size);
  return match?.stock_quantity ?? option.stock;
}

export type PriceSpan = { min: number; max: number };

export function productPriceSpan(product: MarketplaceProduct): PriceSpan {
  const prices = [product.price];
  for (const variant of product.variants) {
    if (variant.is_active === false) continue;
    for (const size of variant.sizes) {
      if (size.is_active === false) continue;
      prices.push(size.price);
    }
  }
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function catalogPriceBounds(products: MarketplaceProduct[]): PriceSpan {
  if (products.length === 0) return { min: 0, max: 0 };
  const spans = products.map(productPriceSpan);
  return {
    min: Math.min(...spans.map((span) => span.min)),
    max: Math.max(...spans.map((span) => span.max)),
  };
}

export function productMatchesPriceRange(product: MarketplaceProduct, range: PriceSpan) {
  const span = productPriceSpan(product);
  return span.max >= range.min && span.min <= range.max;
}
