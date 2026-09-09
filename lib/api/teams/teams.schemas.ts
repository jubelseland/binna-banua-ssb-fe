import { z } from "zod";

const optionalId = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((v) => (v != null ? String(v) : undefined));

export const teamCoachSchema = z
  .object({
    id: optionalId,
    name: z.string(),
    role: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
  })
  .passthrough();

export const teamPlayerSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    student_id: optionalId,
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

const coachEmployeeSchema = z
  .object({
    id: optionalId,
    full_name: z.string().nullable().optional(),
    photo_path: z.string().nullable().optional(),
  })
  .passthrough();

const coachProfileSchema = z
  .object({
    id: optionalId,
    photo_path: z.string().nullable().optional(),
    employee: coachEmployeeSchema.nullable().optional(),
  })
  .passthrough();

export const coachAssignmentSchema = z
  .object({
    id: optionalId,
    assignment_type: z.string().nullable().optional(),
    assignment_type_code: z.string().nullable().optional(),
    starts_at: z.string().nullable().optional(),
    ends_at: z.string().nullable().optional(),
    coach_profile: coachProfileSchema.nullable().optional(),
  })
  .passthrough();

const ageClassObjectSchema = z
  .object({
    name: z.string().nullable().optional(),
    code: z.string().nullable().optional(),
  })
  .passthrough();

export const studentTeamApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    name: z.string(),
    is_active: z.boolean().optional(),
    age_class_id: optionalId,
    age_class: z.union([z.string(), ageClassObjectSchema]).nullable().optional(),
    description: z.string().nullable().optional(),
    coach: teamCoachSchema.nullable().optional(),
    coach_name: z.string().nullable().optional(),
    coach_assignments: z.array(coachAssignmentSchema).optional().default([]),
    players: z.array(teamPlayerSchema).optional(),
  })
  .passthrough();

export const studentTeamApiResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentTeamApiSchema.nullable(),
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
export type CoachAssignment = z.infer<typeof coachAssignmentSchema>;
export type StudentTeamApi = z.infer<typeof studentTeamApiSchema>;