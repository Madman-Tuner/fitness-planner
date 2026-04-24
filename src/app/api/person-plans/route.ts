import { handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { personPlanSchema } from "@/lib/schemas";
import { toExerciseDTO } from "@/lib/serializers";

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, personPlanSchema);

    const sourceTemplate = body.sourceTemplateId
      ? await prisma.planTemplate.findUnique({
          where: { id: body.sourceTemplateId },
          include: {
            exercises: {
              orderBy: { sortOrder: "asc" },
            },
          },
        })
      : null;

    const plan = await prisma.personPlan.create({
      data: {
        personId: body.personId,
        sourceTemplateId: body.sourceTemplateId,
        name: body.name,
        description: body.description,
        exercises: {
          create: (sourceTemplate?.exercises ?? []).map((exercise) => ({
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
          })),
        },
      },
      include: {
        exercises: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    return ok(
      {
        ...plan,
        exercises: plan.exercises.map(toExerciseDTO),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}
