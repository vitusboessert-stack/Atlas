import type {
  ExerciseDefinition,
  FitnessGoal,
  LoggedSet,
  OverloadRecommendation,
  WorkoutLog,
} from '../types/atlas';

function getRepRangeForGoal(goal: FitnessGoal, isCompound: boolean): { min: number; max: number } {
  switch (goal) {
    case 'strength':
      return isCompound ? { min: 3, max: 6 } : { min: 6, max: 10 };
    case 'hypertrophy':
      return isCompound ? { min: 6, max: 10 } : { min: 8, max: 14 };
    case 'recomposition':
      return isCompound ? { min: 6, max: 10 } : { min: 8, max: 12 };
    case 'endurance':
      return { min: 12, max: 18 };
    default:
      return { min: 8, max: 12 };
  }
}

export function estimateOneRepMaxKg(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  // Epley formula
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Calculates the Progressive Overload target from the user's most recent completed workout
 * for a given exercise. Uses a Double Progression model tailored to fitness goal and equipment.
 */
export function calculateProgressiveOverload(
  exerciseId: string,
  workouts: WorkoutLog[],
  goal: FitnessGoal,
  exerciseDef?: ExerciseDefinition,
): OverloadRecommendation | null {
  // Workouts are expected newest-first, sort defensively
  const sorted = [...workouts].sort(
    (a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime(),
  );

  for (const workout of sorted) {
    const match = workout.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;

    const workingSets = match.sets.filter((s) => s.completed && !s.isWarmup && s.reps > 0);
    if (workingSets.length === 0) continue;

    // Identify top working set (highest weight, tie-break highest reps)
    const topSet = workingSets.reduce((best, curr) => {
      if (curr.weightKg > best.weightKg) return curr;
      if (curr.weightKg === best.weightKg && curr.reps > best.reps) return curr;
      return best;
    }, workingSets[0]);

    const allSetsAtTopWeight = workingSets.filter((s) => s.weightKg === topSet.weightKg);
    const minRepsAtTop = Math.min(...allSetsAtTopWeight.map((s) => s.reps));
    const isCompound = exerciseDef?.isCompound ?? true;
    const incrementKg = exerciseDef?.incrementKg ?? 2.5;
    const { min: repFloor, max: repCeiling } = getRepRangeForGoal(goal, isCompound);

    // Bodyweight-only exercise (incrementKg === 0): always progress reps
    if (incrementKg === 0 || topSet.weightKg === 0) {
      const nextReps = topSet.reps + 1;
      return {
        isOverloadExpected: true,
        type: 'reps',
        targetWeightKg: topSet.weightKg,
        targetReps: nextReps,
        previousWeightKg: topSet.weightKg,
        previousReps: topSet.reps,
        previousDate: workout.finishedAt,
        reason: `Letztes Mal ${topSet.reps} Wdh. geschafft — steige heute auf ${nextReps} Wdh.`,
      };
    }

    // Weight Progression: user hit or exceeded the goal's rep ceiling on working sets
    if (minRepsAtTop >= repCeiling || topSet.reps >= repCeiling + 1) {
      const nextWeightKg = Math.round((topSet.weightKg + incrementKg) * 4) / 4;
      const nextReps = Math.max(repFloor, Math.min(topSet.reps - 2, repCeiling - 2));
      return {
        isOverloadExpected: true,
        type: 'weight',
        targetWeightKg: nextWeightKg,
        targetReps: nextReps,
        previousWeightKg: topSet.weightKg,
        previousReps: topSet.reps,
        previousDate: workout.finishedAt,
        reason: `Wdh.-Limit (${repCeiling}) erreicht — Gewicht um +${incrementKg} kg steigern.`,
      };
    }

    // Rep Progression: keep weight, push +1 rep
    const nextReps = topSet.reps + 1;
    return {
      isOverloadExpected: true,
      type: 'reps',
      targetWeightKg: topSet.weightKg,
      targetReps: nextReps,
      previousWeightKg: topSet.weightKg,
      previousReps: topSet.reps,
      previousDate: workout.finishedAt,
      reason: `Halte ${topSet.weightKg} kg und steigere dich um +1 Wdh. auf ${nextReps} Wdh.`,
    };
  }

  return null;
}

export function getPreviousSetsForExercise(
  exerciseId: string,
  workouts: WorkoutLog[],
): LoggedSet[] {
  const sorted = [...workouts].sort(
    (a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime(),
  );
  for (const w of sorted) {
    const found = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!found) continue;
    const valid = found.sets.filter((s) => s.completed && s.reps > 0);
    if (valid.length === 0) continue;
    const working = valid.filter((s) => !s.isWarmup);
    return working.length > 0 ? working : valid;
  }
  return [];
}

export interface WorkoutPRSummary {
  prCount: number;
  prExerciseIds: string[];
}

/**
 * Evaluates Personal Records (PRs) achieved in the completed exercises by comparing
 * every completed working set against all historical sessions in the database.
 */
export function evaluateWorkoutPRs(
  completedExercises: { exerciseId: string; sets: LoggedSet[] }[],
  previousWorkouts: WorkoutLog[],
): WorkoutPRSummary {
  let prCount = 0;
  const prExerciseIds: string[] = [];

  for (const ex of completedExercises) {
    const currentSets = ex.sets.filter((s) => s.completed && !s.isWarmup && s.reps > 0);
    if (currentSets.length === 0) continue;

    const historicalSets: LoggedSet[] = [];
    for (const prevWorkout of previousWorkouts) {
      const match = prevWorkout.exercises.find((e) => e.exerciseId === ex.exerciseId);
      if (!match) continue;
      for (const s of match.sets) {
        if (s.completed && !s.isWarmup && s.reps > 0) {
          historicalSets.push(s);
        }
      }
    }

    // Require at least one prior logged session to beat a record
    if (historicalSets.length === 0) continue;

    let histMaxWeight = 0;
    let histMax1RM = 0;
    let histMaxVolume = 0;
    let histMaxReps = 0;

    for (const hs of historicalSets) {
      if (hs.weightKg > histMaxWeight) histMaxWeight = hs.weightKg;
      if (hs.reps > histMaxReps) histMaxReps = hs.reps;
      const vol = hs.weightKg * hs.reps;
      if (vol > histMaxVolume) histMaxVolume = vol;
      const e1rm = estimateOneRepMaxKg(hs.weightKg, hs.reps);
      if (e1rm > histMax1RM) histMax1RM = e1rm;
    }

    let beatWeight = false;
    let beat1RM = false;
    let beatBodyweightReps = false;

    for (const cs of currentSets) {
      if (cs.weightKg > 0) {
        if (cs.weightKg > histMaxWeight) beatWeight = true;
        if (estimateOneRepMaxKg(cs.weightKg, cs.reps) > histMax1RM) beat1RM = true;
      } else if (histMaxWeight === 0 && cs.reps > histMaxReps) {
        beatBodyweightReps = true;
      }
    }

    const exercisePRs =
      (beatWeight ? 1 : 0) +
      (beat1RM && !beatWeight ? 1 : beat1RM && beatWeight ? 0 : 0) +
      (beatBodyweightReps ? 1 : 0);

    if (exercisePRs > 0) {
      prCount += exercisePRs;
      prExerciseIds.push(ex.exerciseId);
    }
  }

  return { prCount, prExerciseIds };
}

export interface ExerciseHistoryPoint {
  dateLabel: string;
  isoDate: string;
  maxWeightKg: number;
  maxReps: number;
  totalReps: number;
  volumeKg: number;
  estimated1RMKg: number;
}

export function buildExerciseProgressSeries(
  exerciseId: string,
  workouts: WorkoutLog[],
): ExerciseHistoryPoint[] {
  const chronological = [...workouts].sort(
    (a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime(),
  );

  const points: ExerciseHistoryPoint[] = [];
  for (const w of chronological) {
    const ex = w.exercises.find((item) => item.exerciseId === exerciseId);
    if (!ex) continue;
    const validSets = ex.sets.filter((s) => s.completed && s.reps > 0);
    if (validSets.length === 0) continue;

    let maxWeightKg = 0;
    let maxReps = 0;
    let totalReps = 0;
    let volumeKg = 0;
    let best1RM = 0;

    for (const s of validSets) {
      if (s.weightKg > maxWeightKg) maxWeightKg = s.weightKg;
      if (s.reps > maxReps) maxReps = s.reps;
      totalReps += s.reps;
      volumeKg += s.weightKg * s.reps;
      const e1rm = estimateOneRepMaxKg(s.weightKg, s.reps);
      if (e1rm > best1RM) best1RM = e1rm;
    }

    const d = new Date(w.finishedAt);
    points.push({
      dateLabel: d.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' }),
      isoDate: w.finishedAt,
      maxWeightKg: Math.round(maxWeightKg * 10) / 10,
      maxReps,
      totalReps,
      volumeKg: Math.round(volumeKg),
      estimated1RMKg: best1RM,
    });
  }

  return points;
}
