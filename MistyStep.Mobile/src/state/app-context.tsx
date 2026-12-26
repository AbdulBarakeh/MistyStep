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
import { Appearance, Platform } from "react-native";

import {
  getAppSetting,
  getExercises,
  getPrograms,
  getWorkoutRecords,
  initializeDatabase,
  setAppSetting,
} from "@/database";
import { translate } from "@/localization";
import { configureNotifications } from "@/reminders";
import type { AppLanguage, Exercise, ExerciseProgram, ThemeMode, WorkoutRecord } from "@/types";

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
  theme: ThemeMode;
  language: AppLanguage;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: string, ...values: (string | number)[]) => string;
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
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [language, setLanguageState] = useState<AppLanguage>("en-GB");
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
      const [savedTheme, savedLanguage] = await Promise.all([
        getAppSetting("theme"),
        getAppSetting("language"),
      ]);
      const nextTheme: ThemeMode = savedTheme === "dark" ? "dark" : "light";
      const nextLanguage: AppLanguage = savedLanguage === "da-DK" ? "da-DK" : "en-GB";
      if (mounted.current) {
        setThemeState(nextTheme);
        setLanguageState(nextLanguage);
        Appearance.setColorScheme(nextTheme);
      }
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

  const setTheme = useCallback(async (nextTheme: ThemeMode) => {
    await setAppSetting("theme", nextTheme);
    Appearance.setColorScheme(nextTheme);
    setThemeState(nextTheme);
  }, []);

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    await setAppSetting("language", nextLanguage);
    setLanguageState(nextLanguage);
  }, []);

  const t = useCallback(
    (key: string, ...values: (string | number)[]) => translate(language, key, ...values),
    [language],
  );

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
        theme,
        language,
        setTheme,
        setLanguage,
        t,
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
