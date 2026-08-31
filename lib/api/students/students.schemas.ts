import { z } from "zod";

export const guardianSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  occupation: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  relation: z.string().nullable().optional(),
});

export const studentProfileSchema = z.object({
  id: z.string(),
  tenant_id: z.string().optional(),
  user_id: z.string().optional(),
  player_number: z.string().nullable().optional(),
  batch_id: z.string().nullable().optional(),
  name: z.string(),
  birth_year: z.union([z.string(), z.number()]).nullable().optional(),
  birthdate: z.string().nullable().optional(),
  gender: z.string().nullable().optional(), // 'L' atau 'P'
  address: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
  photo_path: z.string().nullable().optional(),
  join_date: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  guardians: z.array(guardianSchema).optional().default([]),
});

export type StudentProfile = z.infer<typeof studentProfileSchema>;

export const studentProfileResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: studentProfileSchema,
  meta: z.any().nullable().optional(),
});

export type StudentProfileResponse = z.infer<typeof studentProfileResponseSchema>;
