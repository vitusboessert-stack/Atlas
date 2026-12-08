import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Link2,
  MoreHorizontal,
  Plus,
  Timer,
  Trash2,
  TrendingUp,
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

const REST_PRESETS = [30, 60, 90, 120, 150, 180, 240, 300];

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
  const [openExerciseMenuIdx, setOpenExerciseMenuIdx] = useState<number | null>(null);
  const [editingRestTarget, setEditingRestTarget] = useState<{
    exIdx: number;
    setIdx: number;
  } | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
      );
    }, 1000);
    return () => clearInterval(id);
  }, [draft.startedAt]);

  useEffect(() => {
    if (restRemaining === null) return;
    if (restRemaining <= 0) {
      setRestRemaining(null);
      return;
    }
    const id = setTimeout(() => setRestRemaining((r) => (r !== null ? r - 1 : null)), 1000);
    return () => clearInterval(id);
  }, [restRemaining]);

  const handleAddExercises = (chosen: ExerciseDefinition[]) => {
    const newItems: LoggedExercise[] = chosen.map((def, exOffset) => {
      const prevSets = getPreviousSetsForExercise(def.id, workouts);
      const overload = calculateProgressiveOverload(def.id, workouts, goal, def);
      const defaultRest = def.defaultRestSeconds || 120;

      const initialSets: LoggedSet[] =
        prevSets.length > 0
          ? prevSets.map((ps, i) => ({
              id: `set_${Date.now()}_${exOffset}_${i}`,
              weightKg: overload?.isOverloadExpected && i === 0 ? overload.targetWeightKg : ps.weightKg,
              reps: overload?.isOverloadExpected && i === 0 ? overload.targetReps : ps.reps,
              completed: false,
              isWarmup: ps.isWarmup,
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
      setRestRemaining(restSec);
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
      await onFinishWorkout(draft, elapsedSec);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#F6F6F3] dark:bg-black flex flex-col animate-atlas-sheet">
      {/* Native iOS Translucent Top Bar */}
      <header className="sticky top-0 z-30 bg-white/88 dark:bg-black/90 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="px-4 py-3 max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMinimize}
              className="min-h-[40px] px-3.5 rounded-xl bg-zinc-200/75 dark:bg-[#1C1C21] text-sm font-bold text-zinc-900 dark:text-zinc-200 hover:opacity-80"
            >
              Minimieren
            </button>
            <button
              type="button"
              onClick={() => setRestRemaining((r) => (r === null ? 120 : null))}
              className={`min-h-[40px] px-3.5 rounded-xl border text-sm font-mono-num font-extrabold flex items-center gap-2 transition-colors ${
                restRemaining !== null
                  ? 'bg-[#007AFF]/15 dark:bg-[#0A84FF]/20 border-[#007AFF] dark:border-[#0A84FF] text-[#007AFF] dark:text-[#0A84FF]'
                  : 'bg-zinc-200/75 dark:bg-[#1C1C21] border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-200'
              }`}
              title="Pausen-Timer starten/stoppen"
            >
              <Timer className="w-4 h-4 stroke-[2.5]" />
              {restRemaining !== null ? formatDuration(restRemaining) : 'Timer'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* 1-click KG / LBS toggle */}
            <button
              type="button"
              onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
              className="min-h-[40px] px-3.5 rounded-xl bg-zinc-200/75 dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 text-sm font-extrabold text-zinc-900 dark:text-white hover:border-[#007AFF] dark:hover:border-[#0A84FF] transition-colors"
              title="Gewichtseinheit umschalten (kg / lbs)"
            >
              <span className={unit === 'kg' ? 'text-[#007AFF] dark:text-[#0A84FF]' : 'text-zinc-400 dark:text-zinc-500'}>
                KG
              </span>
              <span className="text-zinc-400 dark:text-zinc-600 mx-1">/</span>
              <span className={unit === 'lbs' ? 'text-[#007AFF] dark:text-[#0A84FF]' : 'text-zinc-400 dark:text-zinc-500'}>
                LBS
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="min-h-[40px] px-5 rounded-xl bg-[#30D158] hover:opacity-90 text-black font-extrabold text-sm transition-opacity disabled:opacity-50"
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
              className="w-full bg-transparent font-display text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white focus:outline-none border-b border-transparent focus:border-zinc-300 dark:focus:border-white/20 pb-0.5 tracking-tight"
              aria-label="Workout Titel"
            />
            <div className="flex items-center gap-5 text-sm font-bold text-zinc-500 dark:text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 stroke-[2.5] text-zinc-400" />
                {new Date(draft.startedAt).toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="flex items-center gap-1.5 font-mono-num text-base font-extrabold text-zinc-900 dark:text-white">
                <Clock className="w-4 h-4 stroke-[2.5] text-[#007AFF] dark:text-[#0A84FF]" />
                {formatDuration(elapsedSec)}
              </span>
            </div>
          </div>

          {/* Exercises List */}
          {draft.exercises.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-8 text-center space-y-3 shadow-xs dark:shadow-none">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Noch keine Übungen hinzugefügt
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
              const defaultRest = ex.restSeconds || 120;
              const menuOpen = openExerciseMenuIdx === exIdx;

              return (
                <section key={`${ex.exerciseId}_${exIdx}`} className="space-y-3">
                  {/* Exercise Header + Overload Alert */}
                  <div className="relative flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => def && onInspectExercise(def, 'guide')}
                          className="text-lg sm:text-xl font-extrabold text-[#007AFF] dark:text-[#0A84FF] hover:underline text-left tracking-tight"
                        >
                          {ex.exerciseName}
                        </button>

                        {overload?.isOverloadExpected && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOverloadId(showOverloadDetail ? null : ex.exerciseId)
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF3B30]/12 dark:bg-[#FF3B30]/15 border border-[#FF3B30]/45 hover:bg-[#FF3B30]/20 transition-colors"
                            title="Progressive Overload erwartet — klicken für Details"
                          >
                            <span className="text-lg font-black leading-none text-[#FF3B30]">!</span>
                            <span className="text-sm font-extrabold font-mono-num text-zinc-900 dark:text-white">
                              {overload.targetWeightKg > 0
                                ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
                                : `${overload.targetReps} Wdh.`}
                            </span>
                          </button>
                        )}
                      </div>

                      {showOverloadDetail && overload && (
                        <div className="rounded-xl bg-[#FF3B30]/10 dark:bg-[#FF3B30]/12 border border-[#FF3B30]/35 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200 flex items-center justify-between gap-3">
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
                        <button
                          type="button"
                          onClick={() => onInspectExercise(def, 'guide')}
                          className="w-9 h-7 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 flex items-center justify-center transition-colors"
                          title="3D Guide öffnen"
                        >
                          <Link2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpenExerciseMenuIdx(menuOpen ? null : exIdx)}
                        className="w-9 h-7 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 flex items-center justify-center transition-colors"
                        aria-label={`${ex.exerciseName} Optionen`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="absolute right-0 top-9 z-30 w-60 rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden py-1 animate-atlas-pop">
                        {def && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenExerciseMenuIdx(null);
                              onInspectExercise(def, 'graphs');
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            Übungs-Graph ansehen
                          </button>
                        )}
                        <div className="px-3.5 py-2 border-y border-zinc-200/70 dark:border-white/10">
                          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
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
                                className={`px-2 py-1 rounded-md text-[11px] font-mono-num font-bold ${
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
                          className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10"
                        >
                          Alle Satzpausen wiederherstellen
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(exIdx)}
                          className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Übung entfernen
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Set Table Columns + Interactive KG/LBS Switch */}
                  <div className="grid grid-cols-[46px_1fr_80px_80px_46px] gap-2 items-center text-xs sm:text-sm font-extrabold text-zinc-500 dark:text-zinc-300 px-1">
                    <span className="text-center">Set</span>
                    <span className="text-center">Previous</span>
                    <button
                      type="button"
                      onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
                      className="py-1 px-2 rounded-lg bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 hover:border-[#007AFF] dark:hover:border-[#0A84FF] text-[#007AFF] dark:text-[#0A84FF] text-xs sm:text-sm font-extrabold uppercase tracking-wide transition-colors text-center"
                      title="Klicken um zwischen KG und LBS zu wechseln"
                    >
                      {unit.toUpperCase()}
                    </button>
                    <span className="text-center">Reps</span>
                    <span className="text-center">✓</span>
                  </div>

                  {/* Set Rows & Swipeable Rest Pause Dividers */}
                  <div className="space-y-1.5">
                    {ex.sets.map((s, setIdx) => {
                      const prev = prevSets[setIdx];
                      const displayW =
                        s.weightKg > 0 ? String(toDisplayWeight(s.weightKg, unit)) : '';
                      const restVal = s.restSeconds === undefined ? defaultRest : s.restSeconds;
                      const isEditingRest =
                        editingRestTarget?.exIdx === exIdx &&
                        editingRestTarget?.setIdx === setIdx;

                      return (
                        <React.Fragment key={s.id}>
                          <SwipeableRow
                            onDelete={() => handleRemoveSet(exIdx, setIdx)}
                            deleteLabel="Delete"
                          >
                            <div
                              className={`grid grid-cols-[46px_1fr_80px_80px_46px] gap-2 items-center rounded-xl py-1 px-1 transition-colors ${
                                s.completed
                                  ? 'bg-[#30D158]/15 dark:bg-[#30D158]/12'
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
                                    restVal,
                                  )
                                }
                                className={`min-h-[42px] rounded-xl text-sm font-mono-num font-extrabold flex items-center justify-center ${
                                  s.isWarmup
                                    ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                    : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent text-zinc-900 dark:text-white'
                                }`}
                                title="Tippen für Aufwärmsatz (W)"
                              >
                                {s.isWarmup ? 'W' : setIdx + 1}
                              </button>

                              <div className="text-center text-sm font-mono-num font-bold text-zinc-500 dark:text-zinc-300 truncate">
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
                                    restVal,
                                  );
                                }}
                                className="min-h-[42px] w-full rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 text-center text-base font-mono-num font-extrabold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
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
                                    restVal,
                                  );
                                }}
                                className="min-h-[42px] w-full rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 text-center text-base font-mono-num font-extrabold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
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
                                className={`min-h-[42px] rounded-xl flex items-center justify-center transition-colors ${
                                  s.completed
                                    ? 'bg-[#30D158] text-black'
                                    : 'bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                                }`}
                                aria-label={`Satz ${setIdx + 1} abhaken`}
                              >
                                <Check className="w-5 h-5 stroke-[3]" />
                              </button>
                            </div>
                          </SwipeableRow>

                          {/* Swipeable & Clickable Bold Blue Rest Divider & Timer */}
                          {restVal !== null && (
                            <div>
                              <SwipeableRow
                                onDelete={() => handleDeleteRestPause(exIdx, setIdx)}
                                deleteLabel="Delete"
                              >
                                <div className="flex items-center gap-3 px-1 py-1 bg-[#F6F6F3] dark:bg-black">
                                  <div className="flex-1 h-[3px] bg-[#007AFF]/75 dark:bg-[#0A84FF]/80 rounded-full" />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingRestTarget(
                                        isEditingRest ? null : { exIdx, setIdx },
                                      )
                                    }
                                    className="text-xs sm:text-sm font-mono-num font-extrabold text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 px-1.5 py-0.5 rounded-md transition-opacity"
                                    title="Tippen zum Ändern oder swipen zum Löschen"
                                  >
                                    {formatDuration(restVal)}
                                  </button>
                                  <div className="flex-1 h-[3px] bg-[#007AFF]/75 dark:bg-[#0A84FF]/80 rounded-full" />
                                </div>
                              </SwipeableRow>

                              {isEditingRest && (
                                <div className="mt-1 mb-1.5 rounded-xl bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/15 p-2 flex items-center justify-between gap-1.5 flex-wrap animate-atlas-pop">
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
                                        className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold transition-colors ${
                                          restVal === sec
                                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                                            : 'bg-zinc-100 dark:bg-[#1C1C21] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/15'
                                        }`}
                                      >
                                        {formatDuration(sec)}
                                      </button>
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRestPause(exIdx, setIdx)}
                                    className="px-2.5 py-1 rounded-lg bg-[#FF3B30]/12 text-[#FF3B30] text-xs font-bold"
                                  >
                                    Entfernen
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSet(exIdx)}
                    className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-transparent hover:opacity-85 text-sm font-bold text-zinc-900 dark:text-white transition-opacity"
                  >
                    + Add Set ({formatDuration(defaultRest)})
                  </button>
                </section>
              );
            })
          )}

          {/* Add Exercises & Cancel Workout Buttons */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="w-full min-h-[48px] rounded-xl bg-[#007AFF]/12 dark:bg-[#0A84FF]/15 hover:opacity-85 text-[#007AFF] dark:text-[#0A84FF] font-bold text-base flex items-center justify-center gap-2 transition-opacity"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              Add Exercises
            </button>

            {!confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="w-full min-h-[48px] rounded-xl bg-[#FF3B30]/12 dark:bg-[#FF3B30]/15 hover:opacity-85 text-[#FF3B30] font-bold text-base transition-opacity"
              >
                Cancel Workout
              </button>
            ) : (
              <div className="rounded-xl bg-[#FF3B30]/12 dark:bg-[#FF3B30]/15 border border-[#FF3B30]/40 p-3 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#FF3B30] dark:text-red-200">
                  Workout wirklich verwerfen?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-semibold text-zinc-900 dark:text-white"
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
