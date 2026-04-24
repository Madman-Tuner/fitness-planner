import { z } from "zod";

export const personSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const exerciseVisibilitySchema = z.object({
  showMachine: z.boolean().optional(),
  showMachineSetting: z.boolean().optional(),
  showWeight: z.boolean().optional(),
  showReps: z.boolean().optional(),
  showSets: z.boolean().optional(),
});

export const exerciseBaseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  machine: z.string().trim().max(160).optional().nullable(),
  machineSetting: z.string().trim().max(160).optional().nullable(),
  targetWeight: z.number().min(0).max(1000).optional().nullable(),
  targetReps: z.number().int().min(0).max(200).optional().nullable(),
  targetSets: z.number().int().min(0).max(100).optional().nullable(),
});

export const templateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).optional().nullable(),
  exercises: z
    .array(exerciseBaseSchema.extend(exerciseVisibilitySchema.shape))
    .max(60)
    .optional()
    .default([]),
});

export const personPlanSchema = z.object({
  personId: z.string().cuid(),
  sourceTemplateId: z.string().cuid().optional().nullable(),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).optional().nullable(),
});

export const personPlanExerciseSchema = exerciseBaseSchema
  .extend(exerciseVisibilitySchema.shape)
  .extend({
    sortOrder: z.number().int().min(0).max(500).optional(),
  });

export const startSessionSchema = z.object({
  personId: z.string().cuid(),
  personPlanId: z.string().cuid(),
});

export const updateSessionExerciseSchema = z
  .object({
    machine: z.string().trim().max(160).optional().nullable(),
    machineSetting: z.string().trim().max(160).optional().nullable(),
    targetWeight: z.number().min(0).max(1000).optional().nullable(),
    targetReps: z.number().int().min(0).max(200).optional().nullable(),
    targetSets: z.number().int().min(0).max(100).optional().nullable(),
    actualWeight: z.number().min(0).max(1000).optional().nullable(),
    actualReps: z.number().int().min(0).max(200).optional().nullable(),
  })
  .extend(exerciseVisibilitySchema.shape)
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "Payload must contain at least one editable field",
  });

export const checkSetSchema = z.object({
  delta: z.number().int().min(-1).max(1).optional().default(1),
});
