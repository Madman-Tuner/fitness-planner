import { SessionStatus } from "@prisma/client";

import { fail, handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { startSessionSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, startSessionSchema);

    const existing = await prisma.workoutSession.findFirst({
      where: {
        personId: body.personId,
        status: SessionStatus.ACTIVE,
      },
      include: {
        exercises: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (existing) {
      return ok(existing);
    }

    const plan = await prisma.personPlan.findFirst({
      where: {
        id: body.personPlanId,
        personId: body.personId,
      },
      include: {
        exercises: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (!plan) {
      return fail("Plan not found for this person", 404);
    }

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.workoutSession.create({
        data: {
          personId: body.personId,
          personPlanId: body.personPlanId,
          status: SessionStatus.ACTIVE,
        },
      });

      if (plan.exercises.length > 0) {
        await tx.workoutSessionExercise.createMany({
          data: plan.exercises.map((exercise) => ({
            sessionId: created.id,
            sourceExerciseId: exercise.id,
            sortOrder: exercise.sortOrder,
            name: exercise.name,
            machine: exercise.machine,
            machineSetting: exercise.machineSetting,
            targetWeight: exercise.targetWeight,
            targetReps: exercise.targetReps,
            targetSets: exercise.targetSets,
            showMachine: exercise.showMachine,
            showMachineSetting: exercise.showMachineSetting,
            showWeight: exercise.showWeight,
            showReps: exercise.showReps,
            showSets: exercise.showSets,
            actualWeight: exercise.targetWeight,
            actualReps: exercise.targetReps,
          })),
        });
      }

      await tx.workoutEventLog.create({
        data: {
          sessionId: created.id,
          type: "session_started",
          payload: {
            personPlanId: body.personPlanId,
          },
        },
      });

      return tx.workoutSession.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          exercises: {
            orderBy: { sortOrder: "asc" },
          },
        },
      });
    });

    return ok(session, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
