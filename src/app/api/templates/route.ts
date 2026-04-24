import { handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { templateSchema } from "@/lib/schemas";
import { toExerciseDTO } from "@/lib/serializers";

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, templateSchema);

    const template = await prisma.planTemplate.create({
      data: {
        name: body.name,
        description: body.description,
        exercises: {
          create: body.exercises.map((exercise, index) => ({
            sortOrder: index + 1,
            name: exercise.name,
            machine: exercise.machine,
            machineSetting: exercise.machineSetting,
            targetWeight: exercise.targetWeight,
            targetReps: exercise.targetReps,
            targetSets: exercise.targetSets,
            showMachine: exercise.showMachine ?? true,
            showMachineSetting: exercise.showMachineSetting ?? true,
            showWeight: exercise.showWeight ?? true,
            showReps: exercise.showReps ?? true,
            showSets: exercise.showSets ?? true,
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
        ...template,
        exercises: template.exercises.map(toExerciseDTO),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}
