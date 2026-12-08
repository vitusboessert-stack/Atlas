import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Dumbbell,
  Link2,
  MoreHorizontal,
  Plus,
  Share2,
  Star,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { AddExercisesSheet } from './AddExercisesSheet';
import { SwipeableRow } from './SwipeableRow';
import type {
  ActiveWorkoutDraft,
  CustomExercise,
  ExerciseDefinition,
  FitnessGoal,
  LoggedExercise,
  LoggedSet,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { calculateProgressiveOverload, getPreviousSetsForExercise } from '../lib/overload';
import {
  formatDuration,
  formatWeight,
  formatWeightValue,
  fromDisplayWeight,
  toDisplayWeight,
} from '../lib/units';

export interface CompletedWorkoutSummary {
  workout: WorkoutLog;
  totalWorkouts: number;
  prCount: number;
  prExerciseIds: string[];
}

interface ActiveWorkoutSheetProps {
  draft: ActiveWorkoutDraft;
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  goal: FitnessGoal;
  onUpdateDraft: (next: ActiveWorkoutDraft) => void;
  onFinishWorkout: (
    draft: ActiveWorkoutDraft,
    durationSeconds: number,
  ) => Promise<CompletedWorkoutSummary>;
  onDismissSummary: () => void;
  onCancelWorkout: () => void;
  onMinimize: () => void;
  onInspectExercise: (ex: ExerciseDefinition, tab: 'guide' | 'graphs') => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

interface ActiveRestState {
  exIdx: number;
  setIdx: number;
  remaining: number;
  total: number;
  paused: boolean;
}

const REST_PRESETS = [30, 60, 90, 120, 150, 180, 240, 300];

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function playRestCompleteCue(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([120, 60, 120]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.08, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.2);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export const ActiveWorkoutSheet: React.FC<ActiveWorkoutSheetProps> = ({
  draft,
  exercises,
  workouts,
  unit,
  goal,
  onUpdateDraft,
  onFinishWorkout,
  onDismissSummary,
  onCancelWorkout,
  onMinimize,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
  );
  const [activeRest, setActiveRest] = useState<ActiveRestState | null>(null);
  const [restTrayOpen, setRestTrayOpen] = useState(false);
  const [restCompleteOpen, setRestCompleteOpen] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<CompletedWorkoutSummary | null>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedOverloadId, setExpandedOverloadId] = useState<string | null>(null);
  const [openExerciseMenuIdx, setOpenExerciseMenuIdx] = useState<number | null>(null);
  const [editingRestTarget, setEditingRestTarget] = useState<{
    exIdx: number;
    setIdx: number;
  } | null>(null);

  useEffect(() => {
    if (completedSummary) return;
    const id = setInterval(() => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
      );
    }, 1000);
    return () => clearInterval(id);
  }, [draft.startedAt, completedSummary]);

  useEffect(() => {
    if (!activeRest || activeRest.paused) return;
    if (activeRest.remaining <= 0) {
      setActiveRest(null);
      setRestTrayOpen(false);
      setRestCompleteOpen(true);
      playRestCompleteCue();
      return;
    }
    const id = window.setTimeout(() => {
      setActiveRest((prev) =>
        prev && !prev.paused ? { ...prev, remaining: Math.max(0, prev.remaining - 1) } : prev,
      );
    }, 1000);
    return () => clearTimeout(id);
  }, [activeRest]);

  useEffect(() => {
    if (!restCompleteOpen) return;
    const id = window.setTimeout(() => setRestCompleteOpen(false), 4000);
    return () => clearTimeout(id);
  }, [restCompleteOpen]);

  const handleAddExercises = (chosen: ExerciseDefinition[]) => {
    const newItems: LoggedExercise[] = chosen.map((def, exOffset) => {
      const prevSets = getPreviousSetsForExercise(def.id, workouts);
      const overload = calculateProgressiveOverload(def.id, workouts, goal, def);
      const defaultRest = def.defaultRestSeconds || 120;

      const initialSets: LoggedSet[] =
        prevSets.length > 0
          ? prevSets.slice(0, 3).map((ps, i) => ({
              id: `set_${Date.now()}_${exOffset}_${i}`,
              weightKg:
                overload?.isOverloadExpected && i === 0 ? overload.targetWeightKg : ps.weightKg,
              reps: overload?.isOverloadExpected && i === 0 ? overload.targetReps : ps.reps,
              completed: false,
              isWarmup: false,
              restSeconds: defaultRest,
            }))
          : [
              {
                id: `set_${Date.now()}_${exOffset}_0`,
                weightKg: 0,
                reps: 10,
                completed: false,
                restSeconds: defaultRest,
              },
            ];

      return {
        exerciseId: def.id,
        exerciseName: def.name,
        restSeconds: defaultRest,
        sets: initialSets,
      };
    });

    onUpdateDraft({
      ...draft,
      exercises: [...draft.exercises, ...newItems],
    });
    setShowPicker(false);
  };

  const handleUpdateSet = (
    exIdx: number,
    setIdx: number,
    patch: Partial<LoggedSet>,
    restSec: number | null,
  ) => {
    const nextExercises = draft.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      const nextSets = ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s));
      return { ...ex, sets: nextSets };
    });

    if (patch.completed === true && restSec !== null && restSec > 0) {
      setRestCompleteOpen(false);
      setActiveRest({
        exIdx,
        setIdx,
        remaining: restSec,
        total: restSec,
        paused: false,
      });
    } else if (
      patch.completed === false &&
      activeRest?.exIdx === exIdx &&
      activeRest?.setIdx === setIdx
    ) {
      setActiveRest(null);
      setRestTrayOpen(false);
    }

    onUpdateDraft({ ...draft, exercises: nextExercises });
  };

  const handleAddSet = (exIdx: number) => {
    const nextExercises = draft.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      const last = ex.sets[ex.sets.length - 1];
      const added: LoggedSet = {
        id: `set_${Date.now()}_${ex.sets.length}`,
        weightKg: last ? last.weightKg : 0,
        reps: last ? last.reps : 10,
        completed: false,
        restSeconds: ex.restSeconds || 120,
      };
      return { ...ex, sets: [...ex.sets, added] };
    });
    onUpdateDraft({ ...draft, exercises: nextExercises });
  };

  const handleRemoveSet = (exIdx: number, setIdx: number) => {
    const nextExercises = draft.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
    });
    onUpdateDraft({ ...draft, exercises: nextExercises });
    if (editingRestTarget?.exIdx === exIdx) {
      setEditingRestTarget(null);
    }
    if (activeRest?.exIdx === exIdx && activeRest?.setIdx === setIdx) {
      setActiveRest(null);
      setRestTrayOpen(false);
    }
  };

  const handleDeleteRestPause = (exIdx: number, setIdx: number) => {
    const ex = draft.exercises[exIdx];
    if (!ex) return;
    handleUpdateSet(exIdx, setIdx, { restSeconds: null }, null);
    if (editingRestTarget?.exIdx === exIdx && editingRestTarget?.setIdx === setIdx) {
      setEditingRestTarget(null);
    }
  };

  const handleSetExerciseDefaultRest = (exIdx: number, seconds: number) => {
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        return {
          ...ex,
          restSeconds: seconds,
          sets: ex.sets.map((s) =>
            s.restSeconds === null ? s : { ...s, restSeconds: seconds },
          ),
        };
      }),
    });
  };

  const handleRestoreExerciseRests = (exIdx: number) => {
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const rest = ex.restSeconds || 120;
        return {
          ...ex,
          sets: ex.sets.map((s) => ({ ...s, restSeconds: rest })),
        };
      }),
    });
  };

  const handleRemoveExercise = (exIdx: number) => {
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.filter((_, ei) => ei !== exIdx),
    });
    setOpenExerciseMenuIdx(null);
  };

  const handleApplyOverload = (exIdx: number, targetWeightKg: number, targetReps: number) => {
    const nextExercises = draft.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      return {
        ...ex,
        overloadApplied: true,
        sets: ex.sets.map((s) =>
          s.completed || s.isWarmup
            ? s
            : { ...s, weightKg: targetWeightKg, reps: targetReps },
        ),
      };
    });
    onUpdateDraft({ ...draft, exercises: nextExercises });
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      setActiveRest(null);
      setRestTrayOpen(false);
      setRestCompleteOpen(false);
      const summary = await onFinishWorkout(draft, elapsedSec);
      setCompletedSummary(summary);
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustRest = (deltaSec: number) => {
    setActiveRest((prev) => {
      if (!prev) return null;
      const nextRemaining = Math.max(5, prev.remaining + deltaSec);
      const nextTotal = Math.max(prev.total, nextRemaining);
      return { ...prev, remaining: nextRemaining, total: nextTotal };
    });
  };

  const handleResetRest = () => {
    setActiveRest((prev) => (prev ? { ...prev, remaining: prev.total, paused: false } : null));
  };

  const handleSkipRest = () => {
    setActiveRest(null);
    setRestTrayOpen(false);
  };

  // Completed Workout "Great Job!" Summary Screen
  if (completedSummary) {
    const { workout, totalWorkouts, prCount, prExerciseIds } = completedSummary;
    const durationLabel =
      workout.durationSeconds >= 60
        ? `${Math.floor(workout.durationSeconds / 60)}m`
        : `${workout.durationSeconds}s`;

    const exerciseRows = workout.exercises
      .map((ex) => {
        const doneSets = ex.sets.filter((s) => s.completed && s.reps > 0);
        if (doneSets.length === 0) return null;
        const bestSet = doneSets.reduce((best, curr) => {
          const currScore = curr.weightKg * (1 + curr.reps / 30);
          const bestScore = best.weightKg * (1 + best.reps / 30);
          if (currScore !== bestScore) return currScore > bestScore ? curr : best;
          return curr.reps > best.reps ? curr : best;
        }, doneSets[0]);
        return {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          count: doneSets.length,
          bestSet,
          isPR: prExerciseIds.includes(ex.exerciseId),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const handleShare = async () => {
      const lines = [
        `${workout.title} · ${durationLabel} · ${formatWeight(workout.totalVolumeKg, unit)} · ${prCount} PRs`,
        ...exerciseRows.map(
          (r) =>
            `${r.count} × ${r.exerciseName}: ${
              r.bestSet.weightKg > 0
                ? `${formatWeight(r.bestSet.weightKg, unit)} × ${r.bestSet.reps}`
                : `${r.bestSet.reps} reps`
            }`,
        ),
      ].join('\n');
      try {
        if (navigator.share) {
          await navigator.share({ title: workout.title, text: lines });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(lines);
        }
      } catch {
        // Ignore cancelled share
      }
    };

    return (
      <div className="fixed inset-0 z-50 bg-[#F6F6F3] dark:bg-black text-zinc-900 dark:text-white flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] animate-atlas-fade">
        <div className="px-4 pt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onDismissSummary}
            className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-[#1C1C21] text-zinc-700 dark:text-zinc-200 hover:opacity-80 flex items-center justify-center transition-opacity"
            aria-label="Zusammenfassung schließen"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="w-8 h-8 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 flex items-center justify-center transition-opacity"
            aria-label="Workout teilen"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-5 pb-14">
          {/* 3 Gold Stars + Great Job */}
          <div className="flex flex-col items-center text-center mb-10">
            <div className="flex items-end gap-2.5 mb-4" aria-hidden="true">
              <Star className="w-6 h-6 text-[#FFD60A] fill-[#FFD60A]" />
              <Star className="w-10 h-10 text-[#FFD60A] fill-[#FFD60A] -translate-y-1.5" />
              <Star className="w-6 h-6 text-[#FFD60A] fill-[#FFD60A]" />
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Great Job!</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              That&apos;s your {formatOrdinal(totalWorkouts)} workout!
            </p>
          </div>

          {/* Summary Card */}
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0B0B0E] border border-zinc-200 dark:border-white/15 p-4 space-y-3 shadow-sm dark:shadow-none">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">{workout.title}</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {new Date(workout.finishedAt).toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-zinc-800 dark:text-zinc-200 pt-0.5">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                {durationLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Dumbbell className="w-3.5 h-3.5 text-zinc-400" />
                {formatWeight(workout.totalVolumeKg, unit)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Trophy
                  className={`w-3.5 h-3.5 ${
                    prCount > 0 ? 'text-[#FFD60A]' : 'text-zinc-400'
                  }`}
                />
                {prCount} {prCount === 1 ? 'PR' : 'PRs'}
              </span>
            </div>

            {exerciseRows.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-900 dark:text-white">
                  <span>Exercise</span>
                  <span>Best Set</span>
                </div>
                <div className="space-y-1">
                  {exerciseRows.map((row) => (
                    <div
                      key={row.exerciseId}
                      className="flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-300"
                    >
                      <span className="truncate">
                        {row.count} × {row.exerciseName}
                      </span>
                      <span className="shrink-0 font-mono-num font-medium inline-flex items-center gap-1">
                        {row.isPR && (
                          <Trophy className="w-3 h-3 text-[#FFD60A]" aria-label="Neuer PR" />
                        )}
                        {row.bestSet.weightKg > 0
                          ? `${formatWeight(row.bestSet.weightKg, unit)} × ${row.bestSet.reps}`
                          : `${row.bestSet.reps} reps`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#F6F6F3] dark:bg-black flex flex-col animate-atlas-sheet">
      {/* Compact Native iOS Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-black/92 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="flex justify-center pt-1.5">
          <button
            type="button"
            onClick={onMinimize}
            className="w-9 h-1 rounded-full bg-zinc-300 dark:bg-zinc-600"
            aria-label="Workout minimieren"
          />
        </div>
        <div className="px-4 pb-2.5 pt-1 max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onMinimize}
              className="w-8 h-8 rounded-lg bg-zinc-200/80 dark:bg-[#1C1C21] text-zinc-700 dark:text-zinc-200 hover:opacity-80 flex items-center justify-center transition-opacity"
              aria-label="Workout minimieren"
              title="Minimieren"
            >
              <ChevronDown className="w-4 h-4 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeRest) {
                  setRestTrayOpen((o) => !o);
                } else {
                  setRestCompleteOpen(false);
                  setActiveRest({
                    exIdx: -1,
                    setIdx: -1,
                    remaining: 120,
                    total: 120,
                    paused: false,
                  });
                  setRestTrayOpen(true);
                }
              }}
              className={`h-8 px-2.5 rounded-lg flex items-center justify-center transition-colors ${
                activeRest
                  ? 'bg-[#007AFF]/15 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'bg-zinc-200/80 dark:bg-[#1C1C21] text-zinc-700 dark:text-zinc-200 hover:opacity-80'
              }`}
              aria-label="Pausen-Timer"
              title="Pausen-Timer öffnen"
            >
              <Timer className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>

          <div className="text-center min-w-[48px]">
            {activeRest && (
              <button
                type="button"
                onClick={() => setRestTrayOpen((o) => !o)}
                className="text-xs font-mono-num font-bold text-zinc-800 dark:text-zinc-200 px-2 py-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10"
              >
                {formatDuration(activeRest.remaining)}
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleFinish}
            className="h-8 px-3.5 rounded-lg bg-[#30D158] hover:opacity-90 text-black font-bold text-xs sm:text-[13px] transition-opacity disabled:opacity-50"
          >
            {saving ? 'Speichert…' : 'Finish'}
          </button>
        </div>
      </header>

      {/* Main Scrollable Workout Logger */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-3.5">
        <div
          className={`max-w-3xl mx-auto space-y-5 ${
            restTrayOpen && activeRest ? 'pb-44' : 'pb-16'
          }`}
        >
          {/* Compact Workout Title & Date/Clock */}
          <div className="space-y-1">
            <div className="relative flex items-center gap-2">
              <input
                type="text"
                value={draft.title}
                onChange={(e) => onUpdateDraft({ ...draft, title: e.target.value })}
                className="min-w-0 flex-1 bg-transparent font-display text-2xl font-extrabold text-zinc-900 dark:text-white focus:outline-none border-b border-transparent focus:border-zinc-300 dark:focus:border-white/20 tracking-tight"
                aria-label="Workout Titel"
              />
              <button
                type="button"
                onClick={() => setHeaderMenuOpen((o) => !o)}
                className="w-7 h-6 rounded-md bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center shrink-0"
                aria-label="Workout Optionen"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>

              {headerMenuOpen && (
                <div className="absolute right-0 top-8 z-30 w-48 rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 shadow-2xl py-1 animate-atlas-pop">
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      setShowPicker(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10"
                  >
                    Übung hinzufügen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      setConfirmCancel(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/10"
                  >
                    Workout abbrechen
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                <span>
                  {new Date(draft.startedAt).toLocaleDateString('de-DE', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono-num">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>{formatDuration(elapsedSec)}</span>
              </div>
            </div>
          </div>

          {/* Exercises List */}
          {draft.exercises.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-6 text-center space-y-2 shadow-xs dark:shadow-none">
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Noch keine Übungen hinzugefügt
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Füge eine Übung hinzu — Atlas zeigt dir automatisch deine vorherigen Sätze und
                Progressive Overload.
              </p>
            </div>
          ) : (
            draft.exercises.map((ex, exIdx) => {
              const def = exercises.find((d) => d.id === ex.exerciseId);
              const prevSets = getPreviousSetsForExercise(ex.exerciseId, workouts);
              const overload = calculateProgressiveOverload(ex.exerciseId, workouts, goal, def);
              const showOverloadDetail = expandedOverloadId === ex.exerciseId;
              const defaultRest = ex.restSeconds || 120;
              const menuOpen = openExerciseMenuIdx === exIdx;

              return (
                <section key={`${ex.exerciseId}_${exIdx}`} className="space-y-2">
                  {/* Compact Exercise Header */}
                  <div className="relative flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => def && onInspectExercise(def, 'guide')}
                          className="text-[15px] font-bold text-[#007AFF] dark:text-[#0A84FF] hover:underline text-left tracking-tight truncate"
                        >
                          {ex.exerciseName}
                        </button>

                        {overload?.isOverloadExpected && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOverloadId(showOverloadDetail ? null : ex.exerciseId)
                            }
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#FF3B30]/12 border border-[#FF3B30]/35 text-[11px] font-mono-num font-bold text-[#FF3B30]"
                            title="Progressive Overload Ziel"
                          >
                            <span>!</span>
                            <span className="text-zinc-900 dark:text-white">
                              {overload.targetWeightKg > 0
                                ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
                                : `${overload.targetReps} Wdh.`}
                            </span>
                          </button>
                        )}
                      </div>

                      {showOverloadDetail && overload && (
                        <div className="mt-1.5 rounded-lg bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-2.5 py-1.5 text-[11px] text-zinc-800 dark:text-zinc-200 flex items-center justify-between gap-2">
                          <span>{overload.reason}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleApplyOverload(
                                exIdx,
                                overload.targetWeightKg,
                                overload.targetReps,
                              )
                            }
                            className="shrink-0 px-2 py-0.5 rounded-md bg-[#FF3B30] text-white font-bold text-[10px]"
                          >
                            Übernehmen
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {def && (
                        <button
                          type="button"
                          onClick={() => onInspectExercise(def, 'guide')}
                          className="w-7 h-6 rounded-md bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 flex items-center justify-center transition-opacity"
                          title="3D Guide öffnen"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpenExerciseMenuIdx(menuOpen ? null : exIdx)}
                        className="w-7 h-6 rounded-md bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 flex items-center justify-center transition-opacity"
                        aria-label={`${ex.exerciseName} Optionen`}
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="absolute right-0 top-7 z-30 w-56 rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden py-1 animate-atlas-pop">
                        {def && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenExerciseMenuIdx(null);
                              onInspectExercise(def, 'graphs');
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            Übungs-Graph ansehen
                          </button>
                        )}
                        <div className="px-3 py-2 border-y border-zinc-200/70 dark:border-white/10">
                          <p className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                            Standard-Satzpause
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {[60, 90, 120, 150, 180].map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => {
                                  handleSetExerciseDefaultRest(exIdx, sec);
                                  setOpenExerciseMenuIdx(null);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-mono-num font-bold ${
                                  defaultRest === sec
                                    ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                                    : 'bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-200'
                                }`}
                              >
                                {formatDuration(sec)}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handleRestoreExerciseRests(exIdx);
                            setOpenExerciseMenuIdx(null);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10"
                        >
                          Satzpausen wiederherstellen
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(exIdx)}
                          className="w-full px-3 py-2 text-left text-xs font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Übung entfernen
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Compact Set Table Columns (No KG/LBS button!) */}
                  <div className="grid grid-cols-[34px_1fr_68px_60px_34px] gap-1.5 items-center text-[11px] font-bold text-zinc-500 dark:text-zinc-300 px-1">
                    <span className="text-center">Set</span>
                    <span className="text-center">Previous</span>
                    <span className="text-center">{unit}</span>
                    <span className="text-center">Reps</span>
                    <span className="text-center">✓</span>
                  </div>

                  {/* Set Rows & Inline Rest Progress / Divider */}
                  <div className="space-y-1">
                    {ex.sets.map((s, setIdx) => {
                      const prev = prevSets[setIdx];
                      const displayW =
                        s.weightKg > 0 ? String(toDisplayWeight(s.weightKg, unit)) : '';
                      const restVal = s.restSeconds === undefined ? defaultRest : s.restSeconds;
                      const isEditingRest =
                        editingRestTarget?.exIdx === exIdx &&
                        editingRestTarget?.setIdx === setIdx;
                      const isActiveRestHere =
                        activeRest?.exIdx === exIdx && activeRest?.setIdx === setIdx;
                      const progressPct = isActiveRestHere
                        ? Math.max(
                            0,
                            Math.min(
                              100,
                              (activeRest.remaining / Math.max(1, activeRest.total)) * 100,
                            ),
                          )
                        : 0;

                      return (
                        <React.Fragment key={s.id}>
                          <SwipeableRow
                            onDelete={() => handleRemoveSet(exIdx, setIdx)}
                            deleteLabel="Delete"
                          >
                            <div
                              className={`grid grid-cols-[34px_1fr_68px_60px_34px] gap-1.5 items-center rounded-lg py-0.5 px-1 transition-colors ${
                                s.completed
                                  ? 'bg-[#30D158]/20 dark:bg-[#113D1E]'
                                  : 'bg-[#F6F6F3] dark:bg-black'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateSet(
                                    exIdx,
                                    setIdx,
                                    { isWarmup: !s.isWarmup },
                                    null,
                                  )
                                }
                                className={`h-7 rounded-md text-xs font-mono-num font-bold flex items-center justify-center ${
                                  s.isWarmup
                                    ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                    : s.completed
                                      ? 'text-zinc-900 dark:text-white'
                                      : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent text-zinc-900 dark:text-white'
                                }`}
                                title="Tippen für Aufwärmsatz (W)"
                              >
                                {s.isWarmup ? 'W' : setIdx + 1}
                              </button>

                              <div className="text-center text-xs font-mono-num font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap overflow-hidden">
                                {prev
                                  ? prev.weightKg > 0
                                    ? `${formatWeightValue(prev.weightKg, unit)} ${unit} × ${prev.reps}`
                                    : `${prev.reps} reps`
                                  : '—'}
                              </div>

                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                value={displayW}
                                placeholder={
                                  prev && prev.weightKg > 0
                                    ? formatWeightValue(prev.weightKg, unit)
                                    : '0'
                                }
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  handleUpdateSet(
                                    exIdx,
                                    setIdx,
                                    {
                                      weightKg: Number.isFinite(val)
                                        ? fromDisplayWeight(val, unit)
                                        : 0,
                                    },
                                    null,
                                  );
                                }}
                                className={`h-7 w-full rounded-md text-center text-[13px] font-mono-num font-bold text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#007AFF] dark:focus:ring-[#0A84FF] ${
                                  s.completed
                                    ? 'bg-transparent'
                                    : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent'
                                }`}
                                aria-label={`Satz ${setIdx + 1} Gewicht in ${unit}`}
                              />

                              <input
                                type="number"
                                inputMode="numeric"
                                value={s.reps > 0 ? s.reps : ''}
                                placeholder={prev ? String(prev.reps) : '0'}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  handleUpdateSet(
                                    exIdx,
                                    setIdx,
                                    { reps: Number.isFinite(val) ? Math.max(0, val) : 0 },
                                    null,
                                  );
                                }}
                                className={`h-7 w-full rounded-md text-center text-[13px] font-mono-num font-bold text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#007AFF] dark:focus:ring-[#0A84FF] ${
                                  s.completed
                                    ? 'bg-transparent'
                                    : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent'
                                }`}
                                aria-label={`Satz ${setIdx + 1} Wiederholungen`}
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateSet(
                                    exIdx,
                                    setIdx,
                                    { completed: !s.completed },
                                    restVal,
                                  )
                                }
                                className={`h-7 rounded-md flex items-center justify-center transition-colors ${
                                  s.completed
                                    ? 'bg-[#30D158] text-black'
                                    : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                                }`}
                                aria-label={`Satz ${setIdx + 1} abhaken`}
                              >
                                <Check className="w-4 h-4 stroke-[3]" />
                              </button>
                            </div>
                          </SwipeableRow>

                          {/* Inline Blue Rest Progress Bar when active for this set, else compact rest divider */}
                          {isActiveRestHere && activeRest ? (
                            <button
                              type="button"
                              onClick={() => setRestTrayOpen(true)}
                              className="relative w-full h-7 rounded-md bg-zinc-200/80 dark:bg-[#0B1726] border border-[#007AFF]/70 dark:border-[#0A84FF] overflow-hidden flex items-center justify-center"
                              aria-label="Pausen-Timer bearbeiten"
                            >
                              <div
                                className="absolute inset-y-0 left-0 bg-[#007AFF] dark:bg-[#0A84FF] transition-[width] duration-500 ease-linear"
                                style={{ width: `${progressPct}%` }}
                              />
                              <span className="relative z-10 text-xs font-mono-num font-bold text-white drop-shadow-xs">
                                {formatDuration(activeRest.remaining)}
                              </span>
                            </button>
                          ) : (
                            restVal !== null && (
                              <div>
                                <SwipeableRow
                                  onDelete={() => handleDeleteRestPause(exIdx, setIdx)}
                                  deleteLabel="Delete"
                                >
                                  <div className="flex items-center gap-2.5 px-1 py-0.5 bg-[#F6F6F3] dark:bg-black">
                                    <div className="flex-1 h-[2px] bg-[#007AFF]/70 dark:bg-[#0A84FF]/80 rounded-full" />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingRestTarget(
                                          isEditingRest ? null : { exIdx, setIdx },
                                        )
                                      }
                                      className="text-[11px] font-mono-num font-bold text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 px-1 transition-opacity"
                                      title="Tippen zum Ändern oder swipen zum Löschen"
                                    >
                                      {formatDuration(restVal)}
                                    </button>
                                    <div className="flex-1 h-[2px] bg-[#007AFF]/70 dark:bg-[#0A84FF]/80 rounded-full" />
                                  </div>
                                </SwipeableRow>

                                {isEditingRest && (
                                  <div className="mt-1 mb-1 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/15 p-1.5 flex items-center justify-between gap-1 flex-wrap animate-atlas-pop">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      {REST_PRESETS.map((sec) => (
                                        <button
                                          key={sec}
                                          type="button"
                                          onClick={() => {
                                            handleUpdateSet(
                                              exIdx,
                                              setIdx,
                                              { restSeconds: sec },
                                              null,
                                            );
                                            setEditingRestTarget(null);
                                          }}
                                          className={`px-2 py-0.5 rounded-md text-[11px] font-mono-num font-bold transition-colors ${
                                            restVal === sec
                                              ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                                              : 'bg-zinc-100 dark:bg-[#1C1C21] text-zinc-700 dark:text-zinc-200'
                                          }`}
                                        >
                                          {formatDuration(sec)}
                                        </button>
                                      ))}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRestPause(exIdx, setIdx)}
                                      className="px-2 py-0.5 rounded-md bg-[#FF3B30]/12 text-[#FF3B30] text-[11px] font-bold"
                                    >
                                      Entfernen
                                    </button>
                                  </div>
                                )}
                              </div>
                            )
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSet(exIdx)}
                    className="w-full h-8 rounded-lg bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent hover:opacity-85 text-xs font-bold text-zinc-900 dark:text-white transition-opacity"
                  >
                    + Add Set ({formatDuration(defaultRest)})
                  </button>
                </section>
              );
            })
          )}

          {/* Compact Add Exercises & Cancel Workout Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="w-full h-9 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/15 hover:opacity-85 text-[#007AFF] dark:text-[#0A84FF] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-opacity"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Add Exercises
            </button>

            {!confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="w-full h-9 rounded-lg bg-[#FF3B30]/12 dark:bg-[#FF3B30]/15 hover:opacity-85 text-[#FF3B30] font-bold text-xs sm:text-sm transition-opacity"
              >
                Cancel Workout
              </button>
            ) : (
              <div className="rounded-lg bg-[#FF3B30]/12 dark:bg-[#FF3B30]/15 border border-[#FF3B30]/40 p-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#FF3B30] dark:text-red-200">
                  Workout wirklich verwerfen?
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    className="px-2.5 py-1 rounded-md bg-white dark:bg-[#1C1C21] text-xs font-semibold text-zinc-900 dark:text-white"
                  >
                    Nein
                  </button>
                  <button
                    type="button"
                    onClick={onCancelWorkout}
                    className="px-2.5 py-1 rounded-md bg-[#FF3B30] text-xs font-bold text-white"
                  >
                    Verwerfen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Rest Timer Controls Tray (Screenshot 4) */}
      {restTrayOpen && activeRest && (
        <div className="fixed bottom-0 left-0 right-0 z-45 bg-white/95 dark:bg-[#232327]/95 backdrop-blur-xl border-t border-black/10 dark:border-white/10 px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))] shadow-2xl animate-atlas-sheet">
          <div className="max-w-md mx-auto flex items-center justify-between gap-4">
            <div className="flex-1 flex flex-col items-center justify-center">
              <button
                type="button"
                onClick={() =>
                  setActiveRest((prev) => (prev ? { ...prev, paused: !prev.paused } : null))
                }
                className="w-24 h-24 rounded-full bg-zinc-200 dark:bg-[#3A3A3E] hover:opacity-90 active:scale-95 text-zinc-900 dark:text-white font-semibold text-sm flex flex-col items-center justify-center transition-all shadow-inner"
              >
                <span>{activeRest.paused ? 'Resume' : 'Pause'}</span>
                <span className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-300 mt-0.5">
                  {formatDuration(activeRest.remaining)}
                </span>
              </button>
            </div>

            <div className="w-28 space-y-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRestTrayOpen(false)}
                className="w-full h-8 rounded-lg bg-zinc-200 dark:bg-[#3A3A3E] text-zinc-800 dark:text-white flex items-center justify-center"
                aria-label="Timer-Leiste einklappen"
              >
                <ChevronDown className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => handleAdjustRest(-15)}
                  className="h-8 rounded-lg bg-zinc-200 dark:bg-[#3A3A3E] text-zinc-900 dark:text-white text-base font-bold flex items-center justify-center active:scale-95"
                  aria-label="15 Sekunden abziehen"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => handleAdjustRest(15)}
                  className="h-8 rounded-lg bg-zinc-200 dark:bg-[#3A3A3E] text-zinc-900 dark:text-white text-base font-bold flex items-center justify-center active:scale-95"
                  aria-label="15 Sekunden hinzufügen"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleResetRest}
                className="w-full h-8 rounded-lg bg-zinc-200 dark:bg-[#3A3A3E] text-zinc-900 dark:text-white text-xs font-semibold active:scale-95"
              >
                Reset
              </button>

              <button
                type="button"
                onClick={handleSkipRest}
                className="w-full h-8 rounded-lg bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs font-bold active:scale-95"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rest Complete! Floating Alert (Screenshot 5) */}
      {restCompleteOpen && (
        <div
          onClick={() => setRestCompleteOpen(false)}
          role="dialog"
          aria-label="Rest Complete"
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/25 cursor-pointer"
        >
          <div className="rounded-2xl bg-white/95 dark:bg-[#2C2C30]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 px-10 py-6 text-center shadow-2xl animate-atlas-pop max-w-[260px] w-full">
            <div className="text-3xl mb-2" aria-hidden="true">
              🏋️
            </div>
            <p className="text-base font-bold text-zinc-900 dark:text-white">Rest Complete!</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-300 mt-0.5">Get back to work!</p>
          </div>
        </div>
      )}

      {showPicker && (
        <AddExercisesSheet
          exercises={exercises}
          workouts={workouts}
          unit={unit}
          onClose={() => setShowPicker(false)}
          onAddSelected={handleAddExercises}
          onInspectExercise={(ex) => onInspectExercise(ex, 'guide')}
          onCreateCustomExercise={onCreateCustomExercise}
        />
      )}
    </div>
  );
};
