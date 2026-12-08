export type WeightUnit = 'kg' | 'lbs';

export type FitnessGoal = 'strength' | 'hypertrophy' | 'recomposition' | 'endurance';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type BodyPart =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Legs'
  | 'Arms'
  | 'Core'
  | 'Full Body';

export type EquipmentCategory =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Bodyweight';

export type ExerciseMotionType =
  | 'bench_press'
  | 'incline_press'
  | 'squat'
  | 'deadlift'
  | 'row'
  | 'overhead_press'
  | 'lateral_raise'
  | 'pull_up'
  | 'leg_extension'
  | 'hip_thrust'
  | 'curl'
  | 'triceps_extension'
  | 'calf_raise'
  | 'core_raise'
  | 'ab_wheel';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  avatarDataUrl?: string;
  preferredUnit: WeightUnit;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  weeklyTargetDays: number;
  targetBenchKg?: number;
  targetSquatKg?: number;
  targetDeadliftKg?: number;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BodyMeasurement {
  id: string;
  ownerId: string;
  recordedAt: string;
  heightCm: number;
  weightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
  thighCm?: number;
  shoulderCm?: number;
  createdAt?: unknown;
}

export interface TemplateSetSpec {
  id: string;
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
  restSeconds?: number | null;
}

export interface TemplateExercise {
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  sets?: TemplateSetSpec[];
}

export interface WorkoutTemplate {
  id: string;
  ownerId: string;
  name: string;
  folder?: string;
  exercises: TemplateExercise[];
  lastUsedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoggedSet {
  id: string;
  weightKg: number;
  reps: number;
  completed: boolean;
  isWarmup?: boolean;
  restSeconds?: number | null;
}

export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  restSeconds: number;
  overloadApplied?: boolean;
  sets: LoggedSet[];
}

export interface WorkoutLog {
  id: string;
  ownerId: string;
  title: string;
  templateId?: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  unitAtLog: WeightUnit;
  totalVolumeKg: number;
  exercises: LoggedExercise[];
  notes?: string;
  createdAt?: unknown;
}

export interface CustomExercise {
  id: string;
  ownerId: string;
  name: string;
  bodyPart: BodyPart;
  category: EquipmentCategory;
  tips: string[];
  createdAt?: unknown;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  bodyPart: BodyPart;
  category: EquipmentCategory;
  primaryMuscle: string;
  secondaryMuscles: string[];
  motionType: ExerciseMotionType;
  tempo: string;
  defaultRestSeconds: number;
  incrementKg: number;
  isCompound: boolean;
  tips: string[];
  mistakes: string[];
  isCustom?: boolean;
}

export interface OverloadRecommendation {
  isOverloadExpected: boolean;
  type: 'weight' | 'reps' | 'baseline';
  targetWeightKg: number;
  targetReps: number;
  previousWeightKg: number;
  previousReps: number;
  previousDate?: string;
  reason: string;
}

export interface ActiveWorkoutDraft {
  title: string;
  templateId?: string;
  startedAt: string;
  exercises: LoggedExercise[];
  notes: string;
}
