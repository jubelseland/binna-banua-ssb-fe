import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform((v) => String(v));

const moneySchema = z
  .union([z.number(), z.string()])
  .transform((value) => {
    const amount = typeof value === "number" ? value : Number(value);
    return Number.isFinite(amount) ? amount : 0;
  });

export const createMarketplaceOrderItemSchema = z.object({
  product_id: z.string().min(1),
  variant_id: z.string().min(1),
  variant_size_id: z.string().min(1),
  quantity: z.number().int().positive(),
});

export const createMarketplaceOrderPayloadSchema = z.object({
  items: z.array(createMarketplaceOrderItemSchema).min(1),
});

export const marketplaceOrderItemSchema = z
  .object({
    id: idSchema.optional(),
    product_id: idSchema.optional(),
    variant_id: idSchema.optional(),
    variant_size_id: idSchema.optional(),
    name: z.string().nullable().optional(),
    product_name: z.string().nullable().optional(),
    image: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
    quantity: z.number().optional().default(1),
    price: moneySchema.optional(),
    unit_price: moneySchema.optional(),
    subtotal: moneySchema.optional(),
    size: z.string().nullable().optional(),
    color: z.string().nullable().optional(),
  })
  .passthrough();

export const marketplaceOrderSchema = z
  .object({
    id: idSchema,
    status: z.string().optional().default("checkout"),
    total: moneySchema.optional(),
    total_amount: moneySchema.optional(),
    grand_total: moneySchema.optional(),
    items: z.array(marketplaceOrderItemSchema).optional().default([]),
    created_at: z.string().nullable().optional(),
    paid_at: z.string().nullable().optional(),
    payment_method: z.string().nullable().optional(),
    qris_image_url: z.string().nullable().optional(),
  })
  .passthrough();

export const marketplaceOrderResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: marketplaceOrderSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const marketplaceOrderListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(marketplaceOrderSchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type CreateMarketplaceOrderItem = z.infer<typeof createMarketplaceOrderItemSchema>;
export type CreateMarketplaceOrderPayload = z.infer<typeof createMarketplaceOrderPayloadSchema>;
export type MarketplaceOrderItem = z.infer<typeof marketplaceOrderItemSchema>;
export type MarketplaceOrder = z.infer<typeof marketplaceOrderSchema>;
export type MarketplaceOrderResponse = z.infer<typeof marketplaceOrderResponseSchema>;
export type MarketplaceOrderListResponse = z.infer<typeof marketplaceOrderListResponseSchema>;
