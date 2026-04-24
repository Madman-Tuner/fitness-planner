import { SessionStatus } from "@prisma/client";

import { ok, handleError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { toExerciseDTO } from "@/lib/serializers";

export async function GET() {
  try {
    const [persons, templates, plans, activeSessions] = await Promise.all([
      prisma.person.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.planTemplate.findMany({
        include: {
          exercises: {
            orderBy: { sortOrder: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.personPlan.findMany({
        include: {
          exercises: {
            orderBy: { sortOrder: "asc" },
          },
        },
        orderBy: [{ createdAt: "asc" }],
      }),
      prisma.workoutSession.findMany({
        where: {
          status: SessionStatus.ACTIVE,
        },
        include: {
          exercises: {
            orderBy: { sortOrder: "asc" },
          },
        },
      }),
    ]);

    return ok({
      persons,
      templates: templates.map((template) => ({
        ...template,
        exercises: template.exercises.map(toExerciseDTO),
      })),
      plans: plans.map((plan) => ({
        ...plan,
        exercises: plan.exercises.map(toExerciseDTO),
      })),
      activeSessions,
    });
  } catch (error) {
    return handleError(error);
  }
}
