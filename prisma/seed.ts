import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.workoutEventLog.deleteMany();
  await prisma.workoutSessionExercise.deleteMany();
  await prisma.workoutSession.deleteMany();
  await prisma.personPlanExercise.deleteMany();
  await prisma.personPlan.deleteMany();
  await prisma.planTemplateExercise.deleteMany();
  await prisma.planTemplate.deleteMany();
  await prisma.person.deleteMany();

  const [michael, petra] = await Promise.all([
    prisma.person.create({ data: { name: "Michael" } }),
    prisma.person.create({ data: { name: "Petra" } }),
  ]);

  const templates = await Promise.all([
    prisma.planTemplate.create({
      data: {
        name: "Push Day",
        description: "Brust, Schulter, Trizeps",
        exercises: {
          create: [
            {
              sortOrder: 1,
              name: "Brustpresse",
              machine: "Technogym Chest Press",
              machineSetting: "Sitz 4 / Griff mittel",
              targetWeight: 45,
              targetReps: 12,
              targetSets: 4,
            },
            {
              sortOrder: 2,
              name: "Schulterpresse",
              machine: "Shoulder Press",
              machineSetting: "Sitz 3",
              targetWeight: 30,
              targetReps: 10,
              targetSets: 4,
            },
            {
              sortOrder: 3,
              name: "Trizeps Kabelzug",
              machine: "Cable Station",
              machineSetting: "Stufe 8 / Seilgriff",
              targetWeight: 22,
              targetReps: 12,
              targetSets: 3,
            },
          ],
        },
      },
      include: { exercises: true },
    }),
    prisma.planTemplate.create({
      data: {
        name: "Pull Day",
        description: "Rücken, Bizeps",
        exercises: {
          create: [
            {
              sortOrder: 1,
              name: "Latzug breit",
              machine: "Lat Pulldown",
              machineSetting: "Sitz 2 / Polster 6",
              targetWeight: 50,
              targetReps: 10,
              targetSets: 4,
            },
            {
              sortOrder: 2,
              name: "Rudermaschine",
              machine: "Seated Row",
              machineSetting: "Brustpolster 5",
              targetWeight: 42,
              targetReps: 12,
              targetSets: 4,
            },
            {
              sortOrder: 3,
              name: "Bizepscurls Maschine",
              machine: "Biceps Curl",
              machineSetting: "Sitz 3",
              targetWeight: 20,
              targetReps: 12,
              targetSets: 3,
            },
          ],
        },
      },
      include: { exercises: true },
    }),
  ]);

  for (const person of [michael, petra]) {
    for (const template of templates) {
      const personPlan = await prisma.personPlan.create({
        data: {
          personId: person.id,
          sourceTemplateId: template.id,
          name: template.name,
          description: template.description,
        },
      });

      await prisma.personPlanExercise.createMany({
        data: template.exercises.map((exercise) => ({
          personPlanId: personPlan.id,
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
      });
    }
  }

  console.log("Seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
