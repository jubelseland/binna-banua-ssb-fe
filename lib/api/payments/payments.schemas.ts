import { z } from "zod";

export const paymentKindSchema = z.enum(["spp", "event", "other"]);

export const paymentMethodTypeSchema = z.enum(["bank", "qris"]);

export const paymentBillSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    title: z.string(),
    due_date: z.string(),
    amount: z.number(),
    kind: paymentKindSchema.optional().default("spp"),
    is_urgent: z.boolean().optional().default(false),
  })
  .passthrough();

export const paymentHistorySchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    title: z.string(),
    paid_at: z.string(),
    amount: z.number(),
    method: z.string(),
  })
  .passthrough();

export const paymentMethodSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    name: z.string(),
    type: paymentMethodTypeSchema,
    logo: z.string(),
    va_number: z.string().nullable().optional(),
  })
  .passthrough();

export const studentPaymentsSchema = z
  .object({
    pending: z.array(paymentBillSchema).optional().default([]),
    history: z.array(paymentHistorySchema).optional().default([]),
    methods: z.array(paymentMethodSchema).optional().default([]),
  })
  .passthrough();

export const studentPaymentsResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string().optional(),
    data: studentPaymentsSchema.nullable(),
  })
  .passthrough();

export const confirmPaymentPayloadSchema = z.object({
  method_id: z.string(),
});

export const confirmPaymentResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string().optional(),
    data: paymentHistorySchema,
  })
  .passthrough();

export type PaymentKind = z.infer<typeof paymentKindSchema>;
export type PaymentBill = z.infer<typeof paymentBillSchema>;
export type PaymentHistoryItem = z.infer<typeof paymentHistorySchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type StudentPayments = z.infer<typeof studentPaymentsSchema>;
export type StudentPaymentsResponse = z.infer<typeof studentPaymentsResponseSchema>;
export type ConfirmPaymentPayload = z.infer<typeof confirmPaymentPayloadSchema>;
export type ConfirmPaymentResponse = z.infer<typeof confirmPaymentResponseSchema>;
