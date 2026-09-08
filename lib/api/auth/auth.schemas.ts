import { z } from "zod";

export const userRoleSchema = z.enum(["student", "teacher", "parent", "pelatih", "siswa"]);

export const authUserSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    name: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v || "Pengguna"),
    email: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v || ""),
    role: userRoleSchema.optional(), // Keep for backwards compatibility
    roles: z.array(z.string()).optional().default([]),
    avatar_url: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    profiles: z
      .object({
        student: z.any().nullable().optional(),
        employee: z.any().nullable().optional(),
        coach: z.any().nullable().optional(),
      })
      .catchall(z.any())
      .nullable()
      .optional()
      .default({}),
  })
  .passthrough();

export const loginInputSchema = z.object({
  username: z.string().trim().min(1, "Username atau email wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: authUserSchema,
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export function unwrapApiData(payload: unknown): unknown {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: unknown }).data;
  }
  return payload;
}
