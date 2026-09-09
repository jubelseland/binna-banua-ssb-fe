import { z } from "zod";

export const teamCoachSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string(),
    role: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
  })
  .passthrough();

export const teamPlayerSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    student_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string(),
    position: z.string().nullable().optional(),
    number: z.union([z.string(), z.number()]).nullable().optional(),
    is_captain: z.boolean().optional().default(false),
    is_me: z.boolean().optional().default(false),
    photo_url: z.string().nullable().optional(),
  })
  .passthrough();

export const studentTeamSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    name: z.string(),
    age_class: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    coach: teamCoachSchema.nullable().optional(),
    coach_name: z.string().nullable().optional(),
    players: z.array(teamPlayerSchema).optional().default([]),
  })
  .passthrough();

export const studentTeamResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string().optional(),
    data: studentTeamSchema.nullable(),
  })
  .passthrough();

export type TeamCoach = z.infer<typeof teamCoachSchema>;
export type TeamPlayer = z.infer<typeof teamPlayerSchema>;
export type StudentTeam = z.infer<typeof studentTeamSchema>;
export type StudentTeamResponse = z.infer<typeof studentTeamResponseSchema>;
