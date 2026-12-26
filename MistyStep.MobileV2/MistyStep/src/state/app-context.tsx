import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction,
} from "react";
import { Platform } from "react-native";

import { getExercises, getPrograms, getWorkoutRecords, initializeDatabase } from "@/database";
import { configureNotifications } from "@/reminders";
import type { Exercise, ExerciseProgram, WorkoutRecord } from "@/types";

export type ActiveWorkout = {
  program: ExerciseProgram;
  exercises: Exercise[];
  index: number;
  reps: string;
  recordSet: string;
  phase: "exercise" | "pause";
  deadlineAt: number | null;
  remainingSeconds: number | null;
};

type AppData = {
  exercises: Exercise[];
  programs: ExerciseProgram[];
  records: WorkoutRecord[];
  loading: boolean;
  startupError: string | null;
  activeWorkout: ActiveWorkout | null;
  setActiveWorkout: Dispatch<SetStateAction<ActiveWorkout | null>>;
  reload: () => Promise<void>;
  retry: () => Promise<void>;
};

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: PropsWithChildren) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [programs, setPrograms] = useState<ExerciseProgram[]>([]);
  const [records, setRecords] = useState<WorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const mounted = useRef(false);

  const reload = useCallback(async () => {
    const [nextExercises, nextPrograms, nextRecords] = await Promise.all([
      getExercises(),
      getPrograms(),
      getWorkoutRecords(),
    ]);
    if (!mounted.current) return;
    setExercises(nextExercises);
    setPrograms(nextPrograms);
    setRecords(nextRecords);
  }, []);

  const load = useCallback(async () => {
    try {
      await initializeDatabase();
      if (Platform.OS !== "web") await configureNotifications();
      await reload();
      if (mounted.current) setStartupError(null);
    } catch (error) {
      if (mounted.current) {
        setStartupError(
          error instanceof Error ? error.message : "The app could not be initialized.",
        );
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [reload]);

  const retry = useCallback(async () => {
    setLoading(true);
    setStartupError(null);
    await load();
  }, [load]);

  useEffect(() => {
    mounted.current = true;
    void Promise.resolve().then(load);
    return () => {
      mounted.current = false;
    };
  }, [load]);

  return (
    <AppDataContext.Provider
      value={{
        exercises,
        programs,
        records,
        loading,
        startupError,
        activeWorkout,
        setActiveWorkout,
        reload,
        retry,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData(): AppData {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider.");
  return context;
}
