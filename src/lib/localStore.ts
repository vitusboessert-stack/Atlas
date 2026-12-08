import { STARTER_TEMPLATES } from '../data/exercises';
import type {
  BodyMeasurement,
  CustomExercise,
  UserProfile,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/atlas';

const KEYS = {
  profile: 'atlas_local_profile_v1',
  measurements: 'atlas_local_measurements_v1',
  templates: 'atlas_local_templates_v1',
  workouts: 'atlas_local_workouts_v1',
  customExercises: 'atlas_local_custom_exercises_v1',
} as const;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalProfile(): UserProfile | null {
  return readJson<UserProfile | null>(KEYS.profile, null);
}

export function saveLocalProfile(
  updates: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  existingUid?: string,
): UserProfile {
  const current = loadLocalProfile();
  const next: UserProfile = {
    uid: existingUid || current?.uid || makeId('athlete'),
    ...updates,
  };
  writeJson(KEYS.profile, next);
  return next;
}

export function updateLocalPreferredUnit(unit: WeightUnit): void {
  const current = loadLocalProfile();
  if (!current) return;
  writeJson(KEYS.profile, { ...current, preferredUnit: unit });
}

export function clearLocalSession(): void {
  try {
    localStorage.removeItem(KEYS.profile);
  } catch {
    // Ignore
  }
}

export function loadLocalMeasurements(): BodyMeasurement[] {
  return readJson<BodyMeasurement[]>(KEYS.measurements, []).sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
  );
}

export function addLocalMeasurement(
  ownerId: string,
  m: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>,
): BodyMeasurement {
  const list = loadLocalMeasurements();
  const created: BodyMeasurement = {
    id: makeId('meas'),
    ownerId,
    ...m,
  };
  writeJson(KEYS.measurements, [created, ...list]);
  return created;
}

export function loadLocalTemplates(ownerId: string): WorkoutTemplate[] {
  let list = readJson<WorkoutTemplate[]>(KEYS.templates, []);
  if (list.length === 0) {
    list = STARTER_TEMPLATES.map((seed) => ({
      id: makeId('tpl'),
      ownerId,
      name: seed.name,
      folder: seed.folder,
      exercises: seed.exercises,
    }));
    writeJson(KEYS.templates, list);
    return list;
  }

  // Ensure new Example Templates (e.g. Ganzkörper) are present
  const existingKeys = new Set(list.map((t) => `${t.folder || ''}::${t.name}`));
  const missing = STARTER_TEMPLATES.filter(
    (s) => s.folder === 'Example Templates' && !existingKeys.has(`${s.folder}::${s.name}`),
  );
  if (missing.length > 0) {
    const added: WorkoutTemplate[] = missing.map((seed) => ({
      id: makeId('tpl'),
      ownerId,
      name: seed.name,
      folder: seed.folder,
      exercises: seed.exercises,
    }));
    list = [...list, ...added];
    writeJson(KEYS.templates, list);
  }
  return list;
}

export function createLocalTemplate(
  ownerId: string,
  tpl: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): WorkoutTemplate {
  const list = loadLocalTemplates(ownerId);
  const created: WorkoutTemplate = {
    id: makeId('tpl'),
    ownerId,
    ...tpl,
  };
  writeJson(KEYS.templates, [...list, created]);
  return created;
}

export function updateLocalTemplate(
  ownerId: string,
  templateId: string,
  patch: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): WorkoutTemplate | null {
  const list = loadLocalTemplates(ownerId);
  let updatedItem: WorkoutTemplate | null = null;
  const next = list.map((t) => {
    if (t.id !== templateId) return t;
    updatedItem = {
      ...t,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return updatedItem;
  });
  writeJson(KEYS.templates, next);
  return updatedItem;
}

export function deleteLocalTemplate(ownerId: string, templateId: string): void {
  const list = loadLocalTemplates(ownerId).filter((t) => t.id !== templateId);
  writeJson(KEYS.templates, list);
}

export type AtlasTheme = 'dark' | 'light';

export function loadLocalTheme(): AtlasTheme {
  try {
    const val = localStorage.getItem('atlas_theme_v1');
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveLocalTheme(theme: AtlasTheme): void {
  try {
    localStorage.setItem('atlas_theme_v1', theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadLocalWorkouts(): WorkoutLog[] {
  return readJson<WorkoutLog[]>(KEYS.workouts, []).sort(
    (a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime(),
  );
}

export function saveLocalWorkout(
  ownerId: string,
  workout: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>,
): WorkoutLog {
  const list = loadLocalWorkouts();
  const created: WorkoutLog = {
    id: makeId('wrk'),
    ownerId,
    ...workout,
  };
  writeJson(KEYS.workouts, [created, ...list]);

  if (workout.templateId) {
    const templates = readJson<WorkoutTemplate[]>(KEYS.templates, []);
    writeJson(
      KEYS.templates,
      templates.map((t) =>
        t.id === workout.templateId ? { ...t, lastUsedAt: workout.finishedAt } : t,
      ),
    );
  }
  return created;
}

export function importLocalWorkoutsBatch(
  ownerId: string,
  items: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[],
): WorkoutLog[] {
  const list = loadLocalWorkouts();
  const added: WorkoutLog[] = items.map((w) => ({
    id: makeId('imp'),
    ownerId,
    ...w,
  }));
  writeJson(KEYS.workouts, [...added, ...list]);
  return added;
}

export function loadLocalCustomExercises(): CustomExercise[] {
  return readJson<CustomExercise[]>(KEYS.customExercises, []);
}

export function createLocalCustomExercise(
  ownerId: string,
  ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
): CustomExercise {
  const list = loadLocalCustomExercises();
  const created: CustomExercise = {
    id: makeId('cus'),
    ownerId,
    ...ex,
  };
  writeJson(KEYS.customExercises, [...list, created]);
  return created;
}
