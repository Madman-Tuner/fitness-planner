import { z } from "zod";

import { fail, handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { personPlanExerciseSchema } from "@/lib/schemas";

const updateSchema = personPlanExerciseSchema.partial();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ planId: string; exerciseId: string }> },
) {
  try {
    const { planId, exerciseId } = await context.params;
    const body = await parseBody(request, updateSchema);

    const existing = await prisma.personPlanExercise.findFirst({
      where: {
        id: exerciseId,
        personPlanId: planId,
      },
    });

    if (!existing) {
      return fail("Exercise not found", 404);
    }

    const exercise = await prisma.personPlanExercise.update({
      where: { id: exerciseId },
      data: body,
    });

    return ok(exercise);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ planId: string; exerciseId: string }> },
) {
  try {
    const { planId, exerciseId } = await context.params;

    const existing = await prisma.personPlanExercise.findFirst({
      where: {
        id: exerciseId,
        personPlanId: planId,
      },
    });

    if (!existing) {
      return fail("Exercise not found", 404);
    }

    await prisma.personPlanExercise.delete({
      where: { id: exerciseId },
    });

    const rest = await prisma.personPlanExercise.findMany({
      where: { personPlanId: planId },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });

    await prisma.$transaction(
      rest.map((item, index) =>
        prisma.personPlanExercise.update({
          where: { id: item.id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );

    return ok({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return fail(error.issues[0]?.message ?? "Validation failed", 422);
    }

    return handleError(error);
  }
}
