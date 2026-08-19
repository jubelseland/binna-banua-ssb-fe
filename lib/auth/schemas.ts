import { z } from "zod";

export const userRoleSchema = z.enum(["student", "teacher", "parent"]);

export const authUserSchema = z.object({
  id: z.coerce.string().min(1),
  name: z.string().min(1),
  email: z.string().min(1),
  role: userRoleSchema,
  avatar: z.string().nullable().optional(),
  badge: z.string().nullable().optional(),
  schoolDomain: z.string().optional(),
});

export const loginInputSchema = z.object({
  username: z.string().trim().min(1, "Username atau email wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  token_type: z.string().optional(),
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
