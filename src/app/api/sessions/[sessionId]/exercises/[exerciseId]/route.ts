import { fail, handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { updateSessionExerciseSchema } from "@/lib/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string; exerciseId: string }> },
) {
  try {
    const { sessionId, exerciseId } = await context.params;
    const body = await parseBody(request, updateSessionExerciseSchema);

    const existing = await prisma.workoutSessionExercise.findFirst({
      where: {
        id: exerciseId,
        sessionId,
      },
    });

    if (!existing) {
      return fail("Session exercise not found", 404);
    }

    const targetSets = body.targetSets ?? existing.targetSets;
    const completedSets = existing.completedSets;

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.workoutSessionExercise.update({
        where: { id: exerciseId },
        data: {
          ...body,
          completed: targetSets != null ? completedSets >= targetSets : existing.completed,
        },
      });

      await tx.workoutEventLog.create({
        data: {
          sessionId,
          sessionExerciseId: exerciseId,
          type: "exercise_updated",
          payload: body,
        },
      });

      return item;
    });

    return ok(updated);
  } catch (error) {
    return handleError(error);
  }
}
