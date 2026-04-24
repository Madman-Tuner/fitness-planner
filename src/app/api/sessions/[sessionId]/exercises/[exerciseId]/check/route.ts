import { fail, handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { checkSetSchema } from "@/lib/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string; exerciseId: string }> },
) {
  try {
    const { sessionId, exerciseId } = await context.params;
    const { delta } = await parseBody(request, checkSetSchema);

    const existing = await prisma.workoutSessionExercise.findFirst({
      where: {
        id: exerciseId,
        sessionId,
      },
    });

    if (!existing) {
      return fail("Session exercise not found", 404);
    }

    const nextSets = Math.max(0, existing.completedSets + delta);
    const nextCompleted =
      existing.targetSets != null ? nextSets >= existing.targetSets : existing.completed;

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.workoutSessionExercise.update({
        where: { id: exerciseId },
        data: {
          completedSets: nextSets,
          completed: nextCompleted,
        },
      });

      await tx.workoutEventLog.create({
        data: {
          sessionId,
          sessionExerciseId: exerciseId,
          type: delta > 0 ? "set_checked" : "set_unchecked",
          payload: {
            delta,
            completedSets: nextSets,
            targetSets: existing.targetSets,
          },
        },
      });

      return item;
    });

    return ok(updated);
  } catch (error) {
    return handleError(error);
  }
}
