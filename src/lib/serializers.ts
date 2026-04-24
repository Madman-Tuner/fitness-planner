import type {
  Person,
  PersonPlan,
  PersonPlanExercise,
  PlanTemplate,
  PlanTemplateExercise,
  SessionStatus,
  WorkoutSession,
  WorkoutSessionExercise,
} from "@prisma/client";

export type PersonDTO = Person;

export type ExerciseDTO = {
  id: string;
  sortOrder: number;
  name: string;
  machine: string | null;
  machineSetting: string | null;
  targetWeight: number | null;
  targetReps: number | null;
  targetSets: number | null;
  showMachine: boolean;
  showMachineSetting: boolean;
  showWeight: boolean;
  showReps: boolean;
  showSets: boolean;
};

export type PlanTemplateDTO = PlanTemplate & {
  exercises: ExerciseDTO[];
};

export type PersonPlanDTO = PersonPlan & {
  exercises: ExerciseDTO[];
};

export type SessionExerciseDTO = WorkoutSessionExercise;

export type WorkoutSessionDTO = WorkoutSession & {
  exercises: SessionExerciseDTO[];
  status: SessionStatus;
};

export function toExerciseDTO(
  exercise: PlanTemplateExercise | PersonPlanExercise,
): ExerciseDTO {
  return {
    id: exercise.id,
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
  };
}
