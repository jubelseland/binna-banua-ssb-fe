import { z } from "zod";

export const guardianSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string().nullable().optional(),
    occupation: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    relation: z.string().nullable().optional(),
  })
  .passthrough();

export const studentProfileSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    tenant_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    user_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    player_number: z.string().nullable().optional(),
    batch_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string().nullable().optional(),
    nickname: z.string().nullable().optional(),
    birth_place: z.string().nullable().optional(),
    birth_year: z.union([z.string(), z.number()]).nullable().optional(),
    birthdate: z.string().nullable().optional(),
    gender: z.string().nullable().optional(), // 'L' atau 'P'
    religion: z.string().nullable().optional(),
    nik: z.string().nullable().optional(),
    nisn: z.string().nullable().optional(),
    position: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
    photo_path: z.string().nullable().optional(),
    join_date: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    guardians: z.array(guardianSchema).optional().default([]),
  })
  .passthrough();

export type StudentProfile = z.infer<typeof studentProfileSchema>;

export const studentProfileResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentProfileSchema.optional(),
    meta: z.any().nullable().optional(),
  })
  .passthrough();

export type StudentProfileResponse = z.infer<typeof studentProfileResponseSchema>;
