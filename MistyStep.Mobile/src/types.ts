export type Exercise = {
  id: string;
  name: string;
  pointsPerRep: number;
};

export type PointBand = {
  category: string;
  minimumPoints: number;
  maximumPoints: number | null;
};

export type ExerciseProgram = {
  id: string;
  name: string;
  exerciseIds: string[];
  reminderEnabled: boolean;
  reminderTime: string | null;
  reminderDays: number[];
  exerciseDurationInSeconds: number | null;
  pauseDurationInSeconds: number | null;
  pointTable: PointBand[];
};

export type WorkoutRecord = {
  id: string;
  recordSet: string;
  exerciseId: string;
  exerciseProgramId: string;
  reps: number;
};

export type ThemeMode = "light" | "dark";
export type AppLanguage = "en-GB" | "da-DK";
