import * as SQLite from "expo-sqlite";

import type { Exercise, ExerciseProgram, PointBand, WorkoutRecord } from "./types";

type TransferPackage = {
  formatVersion: number;
  type: "exercise" | "program" | "backup";
  exercise?: Exercise;
  program?: ExerciseProgram;
  exercises?: Exercise[];
  programs?: ExerciseProgram[];
  records?: WorkoutRecord[];
};

const databasePromise = SQLite.openDatabaseAsync("mistystep.db");

export async function initializeDatabase(): Promise<void> {
  const db = await databasePromise;
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      points_per_rep REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS programs (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      exercise_ids TEXT NOT NULL,
      exercise_duration_seconds INTEGER,
      pause_duration_seconds INTEGER,
      point_table TEXT NOT NULL DEFAULT '[]',
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_time TEXT,
      reminder_days TEXT NOT NULL DEFAULT '[]'
    );
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY NOT NULL,
      record_set TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      program_id TEXT NOT NULL,
      reps REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  const programColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  const existingColumns = new Set(programColumns.map((column) => column.name));
  if (!existingColumns.has("point_table")) {
    await db.execAsync("ALTER TABLE programs ADD COLUMN point_table TEXT NOT NULL DEFAULT '[]'");
  }
  if (!existingColumns.has("reminder_enabled")) {
    await db.execAsync("ALTER TABLE programs ADD COLUMN reminder_enabled INTEGER NOT NULL DEFAULT 0");
  }
  if (!existingColumns.has("reminder_time")) {
    await db.execAsync("ALTER TABLE programs ADD COLUMN reminder_time TEXT");
  }
  if (!existingColumns.has("reminder_days")) {
    await db.execAsync("ALTER TABLE programs ADD COLUMN reminder_days TEXT NOT NULL DEFAULT '[]'");
  }
  await db.execAsync("CREATE INDEX IF NOT EXISTS records_program_date ON records(program_id, record_set)");

  const count = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM exercises",
  );
  if (count?.count === 0) {
    const seeds: Exercise[] = [
      { id: "9d8ce2f5-1a3a-4504-a5f7-cdc8c6ad2954", name: "Pushups", pointsPerRep: 5 },
      { id: "ea72de54-a3c7-45b1-a87f-7b7522e95bef", name: "Situps", pointsPerRep: 4 },
      { id: "2820de0c-0a79-4e43-9ee9-4b0f31915767", name: "Pullups", pointsPerRep: 5 },
      { id: "e5c2668c-0c79-418b-8da9-f0d965b797cb", name: "Chinups", pointsPerRep: 6 },
      { id: "df91f357-8bbb-4195-a42f-7032a58c5a18", name: "Lunges", pointsPerRep: 2 },
      { id: "cd4b4583-4fae-4c42-ad10-3d0faf92052c", name: "Punches", pointsPerRep: 3 },
    ];
    await db.withTransactionAsync(async () => {
      for (const exercise of seeds) {
        await db.runAsync(
          "INSERT INTO exercises (id, name, points_per_rep) VALUES (?, ?, ?)",
          exercise.id,
          exercise.name,
          exercise.pointsPerRep,
        );
      }
    });
  }
}

export async function getExercises(): Promise<Exercise[]> {
  const db = await databasePromise;
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    points_per_rep: number;
  }>("SELECT id, name, points_per_rep FROM exercises ORDER BY name COLLATE NOCASE");
  return rows.map(({ id, name, points_per_rep }) => ({
    id,
    name,
    pointsPerRep: points_per_rep,
  }));
}

export async function saveExercise(exercise: Exercise): Promise<void> {
  const db = await databasePromise;
  await upsertExercise(db, exercise);
}

export async function deleteExercise(id: string): Promise<void> {
  const db = await databasePromise;
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM records WHERE exercise_id = ?", id);
    const programs = await db.getAllAsync<{ id: string; exercise_ids: string }>(
      "SELECT id, exercise_ids FROM programs",
    );
    for (const program of programs) {
      const ids = parseStringArray(program.exercise_ids, "program exercise IDs")
        .filter((value) => value !== id);
      await db.runAsync(
        "UPDATE programs SET exercise_ids = ? WHERE id = ?",
        JSON.stringify(ids),
        program.id,
      );
    }
    await db.runAsync("DELETE FROM exercises WHERE id = ?", id);
  });
}

export async function getPrograms(): Promise<ExerciseProgram[]> {
  const db = await databasePromise;
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    exercise_ids: string;
    exercise_duration_seconds: number | null;
    pause_duration_seconds: number | null;
    point_table: string;
    reminder_enabled: number;
    reminder_time: string | null;
    reminder_days: string;
  }>("SELECT * FROM programs ORDER BY name COLLATE NOCASE");
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    exerciseIds: parseStringArray(row.exercise_ids, "program exercise IDs"),
    exerciseDurationInSeconds: row.exercise_duration_seconds,
    pauseDurationInSeconds: row.pause_duration_seconds,
    pointTable: parsePointBands(row.point_table),
    reminderEnabled: row.reminder_enabled === 1,
    reminderTime: row.reminder_time,
    reminderDays: parseNumberArray(row.reminder_days, "reminder days"),
  }));
}

export async function saveProgram(program: ExerciseProgram): Promise<void> {
  const db = await databasePromise;
  await upsertProgram(db, program);
}

export async function deleteProgram(id: string): Promise<void> {
  const db = await databasePromise;
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM records WHERE program_id = ?", id);
    await db.runAsync("DELETE FROM programs WHERE id = ?", id);
  });
}

export async function saveWorkoutRecords(records: WorkoutRecord[]): Promise<void> {
  const db = await databasePromise;
  await db.withTransactionAsync(async () => {
    for (const record of records) {
      await db.runAsync(
        "INSERT INTO records (id, record_set, exercise_id, program_id, reps) VALUES (?, ?, ?, ?, ?)",
        record.id,
        record.recordSet,
        record.exerciseId,
        record.exerciseProgramId,
        record.reps,
      );
    }
  });
}

export async function updateWorkoutRecords(records: WorkoutRecord[]): Promise<void> {
  const db = await databasePromise;
  await db.withTransactionAsync(async () => {
    for (const record of records) {
      if (!Number.isFinite(record.reps) || record.reps < 0) {
        throw new Error("Repetitions must be a non-negative number.");
      }
      await upsertRecord(db, record);
    }
  });
}

export async function getAppSetting(key: "theme" | "language"): Promise<string | null> {
  const db = await databasePromise;
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = ?",
    key,
  );
  return row?.value ?? null;
}

export async function setAppSetting(
  key: "theme" | "language",
  value: string,
): Promise<void> {
  const db = await databasePromise;
  await db.runAsync(
    "INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
}

export async function getWorkoutRecords(): Promise<WorkoutRecord[]> {
  const db = await databasePromise;
  const rows = await db.getAllAsync<{
    id: string;
    record_set: string;
    exercise_id: string;
    program_id: string;
    reps: number;
  }>("SELECT id, record_set, exercise_id, program_id, reps FROM records ORDER BY record_set DESC");
  return rows.map((row) => ({
    id: row.id,
    recordSet: row.record_set,
    exerciseId: row.exercise_id,
    exerciseProgramId: row.program_id,
    reps: row.reps,
  }));
}

export async function getWorkoutRecordsForSession(
  programId: string,
  recordSet: string,
): Promise<WorkoutRecord[]> {
  const db = await databasePromise;
  const rows = await db.getAllAsync<{
    id: string;
    record_set: string;
    exercise_id: string;
    program_id: string;
    reps: number;
  }>(
    "SELECT id, record_set, exercise_id, program_id, reps FROM records WHERE program_id = ? AND record_set = ?",
    programId,
    recordSet,
  );
  return rows.map((row) => ({
    id: row.id,
    recordSet: row.record_set,
    exerciseId: row.exercise_id,
    exerciseProgramId: row.program_id,
    reps: row.reps,
  }));
}

export async function exportExercise(exercise: Exercise): Promise<string> {
  return JSON.stringify({ formatVersion: 1, type: "exercise", exercise }, null, 2);
}

export async function exportProgram(programId: string): Promise<string> {
  const [programs, exercises] = await Promise.all([getPrograms(), getExercises()]);
  const program = programs.find((item) => item.id === programId);
  if (!program) throw new Error("The exercise program could not be found.");
  return JSON.stringify({
    formatVersion: 1,
    type: "program",
    program,
    exercises: exercises.filter((exercise) => program.exerciseIds.includes(exercise.id)),
  }, null, 2);
}

export async function exportAllData(): Promise<string> {
  const [exercises, programs, records] = await Promise.all([
    getExercises(),
    getPrograms(),
    getWorkoutRecords(),
  ]);
  return JSON.stringify({ formatVersion: 1, type: "backup", exercises, programs, records }, null, 2);
}

export async function importData(json: string): Promise<void> {
  const transfer = parseTransferPackage(JSON.parse(json) as unknown);
  const db = await databasePromise;
  await db.withTransactionAsync(async () => {
    if (transfer.type === "exercise") {
      await upsertExercise(db, transfer.exercise!);
      return;
    }
    if (transfer.type === "program") {
      for (const exercise of transfer.exercises ?? []) await upsertExercise(db, exercise);
      await upsertProgram(db, transfer.program!);
      return;
    }
    for (const exercise of transfer.exercises ?? []) await upsertExercise(db, exercise);
    for (const program of transfer.programs ?? []) await upsertProgram(db, program);
    for (const record of transfer.records ?? []) await upsertRecord(db, record);
  });
}

async function upsertExercise(db: SQLite.SQLiteDatabase, exercise: Exercise): Promise<void> {
  await db.runAsync(
    `INSERT INTO exercises (id, name, points_per_rep) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, points_per_rep = excluded.points_per_rep`,
    exercise.id,
    exercise.name.trim(),
    exercise.pointsPerRep,
  );
}

async function upsertProgram(db: SQLite.SQLiteDatabase, program: ExerciseProgram): Promise<void> {
  await db.runAsync(
    `INSERT INTO programs (
      id, name, exercise_ids, exercise_duration_seconds, pause_duration_seconds,
      point_table, reminder_enabled, reminder_time, reminder_days
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      exercise_ids = excluded.exercise_ids,
      exercise_duration_seconds = excluded.exercise_duration_seconds,
      pause_duration_seconds = excluded.pause_duration_seconds,
      point_table = excluded.point_table,
      reminder_enabled = excluded.reminder_enabled,
      reminder_time = excluded.reminder_time,
      reminder_days = excluded.reminder_days`,
    program.id,
    program.name.trim(),
    JSON.stringify(program.exerciseIds),
    program.exerciseDurationInSeconds,
    program.pauseDurationInSeconds,
    JSON.stringify(program.pointTable),
    program.reminderEnabled ? 1 : 0,
    program.reminderEnabled ? program.reminderTime : null,
    JSON.stringify(program.reminderEnabled ? program.reminderDays : []),
  );
}

async function upsertRecord(db: SQLite.SQLiteDatabase, record: WorkoutRecord): Promise<void> {
  await db.runAsync(
    `INSERT INTO records (id, record_set, exercise_id, program_id, reps) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       record_set = excluded.record_set,
       exercise_id = excluded.exercise_id,
       program_id = excluded.program_id,
       reps = excluded.reps`,
    record.id,
    record.recordSet,
    record.exerciseId,
    record.exerciseProgramId,
    record.reps,
  );
}

function parseTransferPackage(value: unknown): TransferPackage {
  const source = asObject(value, "MistyStep export");
  const version = source.formatVersion ?? source.FormatVersion ?? 1;
  if (version !== 1) throw new Error("This MistyStep export version is not supported.");

  const type = source.type ?? source.Type;
  if (type === "exercise") {
    return {
      formatVersion: 1,
      type,
      exercise: parseExercise(source.exercise ?? source.Exercise),
    };
  }
  if (type === "program") {
    return {
      formatVersion: 1,
      type,
      program: parseProgram(source.program ?? source.Program),
      exercises: parseArray(source.exercises ?? source.Exercises, parseExercise, "exercises"),
    };
  }
  if (type === "backup") {
    return {
      formatVersion: 1,
      type,
      exercises: parseArray(source.exercises ?? source.Exercises, parseExercise, "exercises"),
      programs: parseArray(source.programs ?? source.Programs, parseProgram, "programs"),
      records: parseArray(source.records ?? source.Records, parseRecord, "records"),
    };
  }
  throw new Error("The selected file does not contain a supported MistyStep export or backup.");
}

function parseExercise(value: unknown): Exercise {
  const source = asObject(value, "exercise");
  const pointsPerRep = source.pointsPerRep ?? source.PointsPerRep;
  if (typeof pointsPerRep !== "number" || !Number.isFinite(pointsPerRep) || pointsPerRep < 0) {
    throw new Error("An imported exercise has an invalid points-per-rep value.");
  }
  return {
    id: requiredString(source.id ?? source.Id, "exercise ID"),
    name: requiredString(source.name ?? source.Name, "exercise name"),
    pointsPerRep,
  };
}

function parseProgram(value: unknown): ExerciseProgram {
  const source = asObject(value, "program");
  const exerciseDuration = source.exerciseDurationInSeconds ?? source.ExerciseDurationInSeconds ?? null;
  const pauseDuration = source.pauseDurationInSeconds ?? source.PauseDurationInSeconds ?? null;
  const reminderDays = source.reminderDays ?? source.ReminderDays ?? [];
  const pointTable = source.pointTable ?? source.PointTable ?? [];
  if (!Array.isArray(pointTable)) throw new Error("An imported program has an invalid point table.");
  if (!Array.isArray(reminderDays) || !reminderDays.every(isFiniteNumber)) {
    throw new Error("An imported program has invalid reminder days.");
  }
  return {
    id: requiredString(source.id ?? source.Id, "program ID"),
    name: requiredString(source.name ?? source.Name, "program name"),
    exerciseIds: parseStringArrayValue(
      source.exerciseIds ?? source.ExerciseIds,
      "program exercise IDs",
    ),
    exerciseDurationInSeconds: parseNullableDuration(exerciseDuration, "exercise duration"),
    pauseDurationInSeconds: parseNullableDuration(pauseDuration, "pause duration"),
    pointTable: pointTable.map(parsePointBand),
    reminderEnabled: source.reminderEnabled === true || source.ReminderEnabled === true,
    reminderTime: optionalString(source.reminderTime ?? source.ReminderTime),
    reminderDays: reminderDays as number[],
  };
}

function parseRecord(value: unknown): WorkoutRecord {
  const source = asObject(value, "workout record");
  const recordSet = requiredString(source.recordSet ?? source.RecordSet, "workout date");
  if (!Number.isFinite(Date.parse(recordSet))) throw new Error("An imported record has an invalid date.");
  const reps = source.reps ?? source.Reps;
  if (typeof reps !== "number" || !Number.isFinite(reps) || reps < 0) {
    throw new Error("An imported record has an invalid repetition count.");
  }
  return {
    id: requiredString(source.id ?? source.Id, "record ID"),
    recordSet,
    exerciseId: requiredString(source.exerciseId ?? source.ExerciseId, "record exercise ID"),
    exerciseProgramId: requiredString(
      source.exerciseProgramId ?? source.ExerciseProgramId,
      "record program ID",
    ),
    reps,
  };
}

function parsePointBand(value: unknown): PointBand {
  const source = asObject(value, "point category");
  const category = source.category ?? source.Category;
  const minimumPoints = source.minimumPoints ?? source.MinimumPoints;
  const maximumPoints = source.maximumPoints ?? source.MaximumPoints ?? null;
  if (
    typeof category !== "string" ||
    !isFiniteNumber(minimumPoints) ||
    (maximumPoints !== null && !isFiniteNumber(maximumPoints))
  ) {
    throw new Error("An imported point category has invalid point limits.");
  }
  return {
    category,
    minimumPoints,
    maximumPoints,
  };
}

function parseArray<T>(
  value: unknown,
  parser: (item: unknown) => T,
  field: string,
): T[] {
  if (!Array.isArray(value)) throw new Error(`The imported backup has invalid ${field}.`);
  return value.map(parser);
}

function parseStringArray(value: string, field: string): string[] {
  return parseStringArrayValue(JSON.parse(value) as unknown, field);
}

function parseStringArrayValue(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`The imported data has invalid ${field}.`);
  }
  return value;
}

function parseNumberArray(value: string, field: string): number[] {
  const result: unknown = JSON.parse(value);
  if (!Array.isArray(result) || !result.every(isFiniteNumber)) {
    throw new Error(`The saved ${field} are invalid.`);
  }
  return result;
}

function parsePointBands(value: string): PointBand[] {
  const result: unknown = JSON.parse(value);
  if (!Array.isArray(result)) throw new Error("The saved point table is invalid.");
  return result.map(parsePointBand);
}

function parseNullableDuration(value: unknown, field: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (!Number.isInteger(value) || (value as number) < 0) {
    throw new Error(`An imported program has an invalid ${field}.`);
  }
  return value as number;
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`The imported ${field} is invalid.`);
  }
  return value as Record<string, unknown>;
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`The imported ${field} is missing.`);
  }
  return value.trim();
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
