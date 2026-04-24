import { handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { personPlanExerciseSchema } from "@/lib/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ planId: string }> },
) {
  try {
    const { planId } = await context.params;
    const body = await parseBody(request, personPlanExerciseSchema);

    const maxOrder = await prisma.personPlanExercise.aggregate({
      where: { personPlanId: planId },
      _max: { sortOrder: true },
    });

    const exercise = await prisma.personPlanExercise.create({
      data: {
        personPlanId: planId,
        sortOrder: body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
        name: body.name,
        machine: body.machine,
        machineSetting: body.machineSetting,
        targetWeight: body.targetWeight,
        targetReps: body.targetReps,
        targetSets: body.targetSets,
        showMachine: body.showMachine ?? true,
        showMachineSetting: body.showMachineSetting ?? true,
        showWeight: body.showWeight ?? true,
        showReps: body.showReps ?? true,
        showSets: body.showSets ?? true,
      },
    });

    return ok(exercise, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
