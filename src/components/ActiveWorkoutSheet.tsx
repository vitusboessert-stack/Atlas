import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  PlayCircle,
  Plus,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AddExercisesSheet } from './AddExercisesSheet';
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

interface ActiveWorkoutSheetProps {
  draft: ActiveWorkoutDraft;
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  goal: FitnessGoal;
  onToggleUnit: (next: WeightUnit) => void;
  onUpdateDraft: (next: ActiveWorkoutDraft) => void;
  onFinishWorkout: (draft: ActiveWorkoutDraft, durationSeconds: number) => Promise<void>;
  onCancelWorkout: () => void;
  onMinimize: () => void;
  onInspectExercise: (ex: ExerciseDefinition, tab: 'guide' | 'graphs') => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

export const ActiveWorkoutSheet: React.FC<ActiveWorkoutSheetProps> = ({
  draft,
  exercises,
  workouts,
  unit,
  goal,
  onToggleUnit,
  onUpdateDraft,
  onFinishWorkout,
  onCancelWorkout,
  onMinimize,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
  );
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedOverloadId, setExpandedOverloadId] = useState<string | null>(null);

  // Elapsed workout timer
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
      );
    }, 1000);
    return () => clearInterval(id);
  }, [draft.startedAt]);

  // Rest countdown timer
  useEffect(() => {
    if (restRemaining === null) return;
    if (restRemaining <= 0) {
      setRestRemaining(null);
      return;
    }
    const id = setTimeout(() => setRestRemaining((r) => (r !== null ? r - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [restRemaining]);

  const handleAddExercises = (chosen: ExerciseDefinition[]) => {
    const newItems: LoggedExercise[] = chosen.map((def, exOffset) => {
      const prevSets = getPreviousSetsForExercise(def.id, workouts);
      const overload = calculateProgressiveOverload(def.id, workouts, goal, def);

      const initialSets: LoggedSet[] =
        prevSets.length > 0
          ? prevSets.map((ps, i) => ({
              id: `set_${Date.now()}_${exOffset}_${i}`,
              weightKg: overload?.isOverloadExpected && i === 0 ? overload.targetWeightKg : ps.weightKg,
              reps: overload?.isOverloadExpected && i === 0 ? overload.targetReps : ps.reps,
              completed: false,
              isWarmup: ps.isWarmup,
            }))
          : [
              {
                id: `set_${Date.now()}_${exOffset}_0`,
                weightKg: 0,
                reps: 10,
                completed: false,
              },
            ];

      return {
        exerciseId: def.id,
        exerciseName: def.name,
        restSeconds: def.defaultRestSeconds,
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
    restSec: number,
  ) => {
    const nextExercises = draft.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      const nextSets = ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s));
      return { ...ex, sets: nextSets };
    });

    if (patch.completed === true) {
      setRestRemaining(restSec || 120);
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
  };

  const handleRemoveExercise = (exIdx: number) => {
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.filter((_, ei) => ei !== exIdx),
    });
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
      await onFinishWorkout(draft, elapsedSec);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-black flex flex-col">
      {/* Top Bar matching Screenshot 4 + 1-Click KG/LBS Toggle */}
      <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMinimize}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#1C1C21] text-sm font-bold text-zinc-200 hover:text-white"
            >
              Minimieren
            </button>
            <button
              type="button"
              onClick={() => setRestRemaining((r) => (r === null ? 120 : null))}
              className={`min-h-[42px] px-3.5 rounded-xl border text-sm font-mono-num font-extrabold flex items-center gap-2 transition-colors ${
                restRemaining !== null
                  ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#0A84FF]'
                  : 'bg-[#1C1C21] border-white/15 text-zinc-200'
              }`}
              title="Pausen-Timer starten/stoppen"
            >
              <Timer className="w-4.5 h-4.5 stroke-[2.5]" />
              {restRemaining !== null ? formatDuration(restRemaining) : 'Timer'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Simple 1-click KG / LBS toggle at the top */}
            <button
              type="button"
              onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#1C1C21] border border-white/15 text-sm font-extrabold text-white hover:border-[#0A84FF] transition-colors"
              title="Gewichtseinheit umschalten (kg / lbs)"
            >
              <span className={unit === 'kg' ? 'text-[#0A84FF]' : 'text-zinc-500'}>KG</span>
              <span className="text-zinc-600 mx-1">/</span>
              <span className={unit === 'lbs' ? 'text-[#0A84FF]' : 'text-zinc-500'}>LBS</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="min-h-[42px] px-5 rounded-xl bg-[#30D158] hover:bg-[#30D158]/90 text-black font-extrabold text-sm transition-colors disabled:opacity-50"
            >
              {saving ? 'Speichert…' : 'Finish'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Workout Logger */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="max-w-3xl mx-auto space-y-6 pb-16">
          {/* Workout Title & Timer */}
          <div className="space-y-2">
            <input
              type="text"
              value={draft.title}
              onChange={(e) => onUpdateDraft({ ...draft, title: e.target.value })}
              className="w-full bg-transparent font-display text-3xl sm:text-4xl font-extrabold text-white focus:outline-none border-b border-transparent focus:border-white/20 pb-0.5 tracking-tight"
              aria-label="Workout Titel"
            />
            <div className="flex items-center gap-5 text-sm font-bold text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 stroke-[2.5] text-zinc-400" />
                {new Date(draft.startedAt).toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="flex items-center gap-1.5 font-mono-num text-base font-extrabold text-white">
                <Clock className="w-4 h-4 stroke-[2.5] text-[#0A84FF]" />
                {formatDuration(elapsedSec)}
              </span>
            </div>
          </div>

          {/* Exercises List */}
          {draft.exercises.length === 0 ? (
            <div className="rounded-2xl bg-[#111114] border border-white/10 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-white">Noch keine Übungen hinzugefügt</p>
              <p className="text-xs text-zinc-400">
                Füge eine Übung hinzu — Atlas zeigt dir automatisch deinen letzten Satz und deinen
                Progressive Overload.
              </p>
            </div>
          ) : (
            draft.exercises.map((ex, exIdx) => {
              const def = exercises.find((d) => d.id === ex.exerciseId);
              const prevSets = getPreviousSetsForExercise(ex.exerciseId, workouts);
              const overload = calculateProgressiveOverload(ex.exerciseId, workouts, goal, def);
              const showOverloadDetail = expandedOverloadId === ex.exerciseId;

              return (
                <section key={`${ex.exerciseId}_${exIdx}`} className="space-y-3">
                  {/* Exercise Header + BOLD RED ! Progressive Overload Alert */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => def && onInspectExercise(def, 'guide')}
                          className="text-lg sm:text-xl font-extrabold text-[#0A84FF] hover:underline text-left tracking-tight"
                        >
                          {ex.exerciseName}
                        </button>

                        {/* BOLD RED ! PROGRESSIVE OVERLOAD BADGE */}
                        {overload?.isOverloadExpected && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOverloadId(showOverloadDetail ? null : ex.exerciseId)
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF3B30]/15 border border-[#FF3B30]/45 hover:bg-[#FF3B30]/25 transition-colors"
                            title="Progressive Overload erwartet — klicken für Details"
                          >
                            <span className="text-lg font-black leading-none text-[#FF3B30]">
                              !
                            </span>
                            <span className="text-sm font-extrabold font-mono-num text-white">
                              {overload.targetWeightKg > 0
                                ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
                                : `${overload.targetReps} Wdh.`}
                            </span>
                          </button>
                        )}
                      </div>

                      {showOverloadDetail && overload && (
                        <div className="rounded-xl bg-[#FF3B30]/12 border border-[#FF3B30]/35 px-3 py-2 text-xs text-zinc-200 flex items-center justify-between gap-3">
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
                            className="shrink-0 px-2.5 py-1 rounded-lg bg-[#FF3B30] text-white font-bold text-[11px]"
                          >
                            Übernehmen
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {def && (
                        <>
                          <button
                            type="button"
                            onClick={() => onInspectExercise(def, 'guide')}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#16161A] border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1"
                            title="Form-Video & Tipps"
                          >
                            <PlayCircle className="w-3.5 h-3.5 text-[#0A84FF]" />
                            <span className="hidden sm:inline">Video</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectExercise(def, 'graphs')}
                            className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16161A] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
                            title="Übungs-Graph"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveExercise(exIdx)}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16161A] border border-white/10 text-zinc-500 hover:text-[#FF3B30] flex items-center justify-center"
                        aria-label={`${ex.exerciseName} entfernen`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Set Table Columns + Interactive KG/LBS Switch */}
                  <div className="grid grid-cols-[46px_1fr_80px_80px_46px] gap-2 items-center text-xs sm:text-sm font-extrabold text-zinc-300 px-1">
                    <span className="text-center">Set</span>
                    <span className="text-center">Previous</span>
                    <button
                      type="button"
                      onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
                      className="py-1 px-2 rounded-lg bg-[#1C1C21] border border-white/15 hover:border-[#0A84FF] hover:bg-[#0A84FF]/15 text-[#0A84FF] text-xs sm:text-sm font-extrabold uppercase tracking-wide transition-colors text-center"
                      title="Klicken um zwischen KG und LBS zu wechseln"
                    >
                      {unit.toUpperCase()}
                    </button>
                    <span className="text-center">Reps</span>
                    <span className="text-center">✓</span>
                  </div>

                  {/* Set Rows */}
                  <div className="space-y-1.5">
                    {ex.sets.map((s, setIdx) => {
                      const prev = prevSets[setIdx];
                      const displayW =
                        s.weightKg > 0 ? String(toDisplayWeight(s.weightKg, unit)) : '';
                      const restLabel = formatDuration(ex.restSeconds || 120);

                      return (
                        <React.Fragment key={s.id}>
                          <div
                            className={`grid grid-cols-[46px_1fr_80px_80px_46px] gap-2 items-center rounded-xl py-1 px-1 transition-colors ${
                              s.completed ? 'bg-[#30D158]/10' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSet(
                                  exIdx,
                                  setIdx,
                                  { isWarmup: !s.isWarmup },
                                  ex.restSeconds,
                                )
                              }
                              onDoubleClick={() => handleRemoveSet(exIdx, setIdx)}
                              className={`min-h-[42px] rounded-xl text-sm font-mono-num font-extrabold flex items-center justify-center ${
                                s.isWarmup
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-[#1C1C21] text-white'
                              }`}
                              title="Tippen für Aufwärmsatz (W)"
                            >
                              {s.isWarmup ? 'W' : setIdx + 1}
                            </button>

                            <div className="text-center text-sm font-mono-num font-bold text-zinc-300 truncate">
                              {prev
                                ? prev.weightKg > 0
                                  ? `${formatWeightValue(prev.weightKg, unit)} ${unit.toUpperCase()} × ${prev.reps}`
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
                                  ex.restSeconds,
                                );
                              }}
                              className="min-h-[42px] w-full rounded-xl bg-[#1C1C21] border border-white/15 text-center text-base font-mono-num font-extrabold text-white focus:outline-none focus:border-[#0A84FF]"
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
                                  ex.restSeconds,
                                );
                              }}
                              className="min-h-[42px] w-full rounded-xl bg-[#1C1C21] border border-white/15 text-center text-base font-mono-num font-extrabold text-white focus:outline-none focus:border-[#0A84FF]"
                              aria-label={`Satz ${setIdx + 1} Wiederholungen`}
                            />

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSet(
                                  exIdx,
                                  setIdx,
                                  { completed: !s.completed },
                                  ex.restSeconds,
                                )
                              }
                              className={`min-h-[42px] rounded-xl flex items-center justify-center transition-colors ${
                                s.completed
                                  ? 'bg-[#30D158] text-black'
                                  : 'bg-[#1C1C21] text-zinc-400 hover:text-white'
                              }`}
                              aria-label={`Satz ${setIdx + 1} abhaken`}
                            >
                              <Check className="w-5 h-5 stroke-[3]" />
                            </button>
                          </div>

                          {/* Bold Blue Rest Divider & Timer */}
                          <div className="flex items-center gap-3 px-1 py-0.5">
                            <div className="flex-1 h-[3px] bg-[#0A84FF]/80 rounded-full" />
                            <span className="text-xs sm:text-sm font-mono-num font-extrabold text-[#0A84FF]">
                              {restLabel}
                            </span>
                            <div className="flex-1 h-[3px] bg-[#0A84FF]/80 rounded-full" />
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSet(exIdx)}
                    className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] hover:bg-[#24242A] text-sm font-bold text-white transition-colors"
                  >
                    + Add Set ({formatDuration(ex.restSeconds || 120)})
                  </button>
                </section>
              );
            })
          )}

          {/* Add Exercises & Cancel Workout Buttons matching Screenshot 4 */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="w-full min-h-[48px] rounded-xl bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 text-[#0A84FF] font-bold text-base flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              Add Exercises
            </button>

            {!confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="w-full min-h-[48px] rounded-xl bg-[#FF3B30]/15 hover:bg-[#FF3B30]/25 text-[#FF3B30] font-bold text-base transition-colors"
              >
                Cancel Workout
              </button>
            ) : (
              <div className="rounded-xl bg-[#FF3B30]/15 border border-[#FF3B30]/40 p-3 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-red-200">
                  Workout wirklich verwerfen?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#1C1C21] text-xs font-semibold text-white"
                  >
                    Nein
                  </button>
                  <button
                    type="button"
                    onClick={onCancelWorkout}
                    className="px-3 py-1.5 rounded-lg bg-[#FF3B30] text-xs font-bold text-white"
                  >
                    Verwerfen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
