import React, { useMemo, useRef, useState } from 'react';
import { Link2, Lock, Minus, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AddExercisesSheet } from './AddExercisesSheet';
import { SwipeableRow } from './SwipeableRow';
import type {
  CustomExercise,
  ExerciseDefinition,
  TemplateExercise,
  TemplateSetSpec,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/atlas';
import { getPreviousSetsForExercise } from '../lib/overload';
import {
  formatDuration,
  formatWeightValue,
  fromDisplayWeight,
  toDisplayWeight,
} from '../lib/units';

interface NewTemplateSheetProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  initialTemplate?: WorkoutTemplate | null;
  onToggleUnit?: (next: WeightUnit) => void;
  onClose: () => void;
  onSaveTemplate: (tpl: {
    name: string;
    folder: string;
    exercises: TemplateExercise[];
  }) => Promise<void>;
  onInspectExercise: (ex: ExerciseDefinition) => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

const REST_PRESETS = [30, 60, 90, 120, 150, 180, 240, 300];

function hydrateTemplateExerciseSets(
  te: TemplateExercise,
  workouts: WorkoutLog[],
): TemplateSetSpec[] {
  if (te.sets && te.sets.length > 0) {
    return te.sets.map((s) => ({ ...s }));
  }
  const prevSets = getPreviousSetsForExercise(te.exerciseId, workouts);
  const count = Math.max(1, te.targetSets || 3);
  return Array.from({ length: count }, (_, idx) => {
    const prev = prevSets[idx];
    return {
      id: `tset_${te.exerciseId}_${idx}_${Date.now()}`,
      weightKg: prev?.weightKg ?? 0,
      reps: prev?.reps ?? te.targetRepsMin ?? 10,
      isWarmup: prev?.isWarmup ?? false,
      restSeconds: te.restSeconds ?? 120,
    };
  });
}

export const NewTemplateSheet: React.FC<NewTemplateSheetProps> = ({
  exercises,
  workouts,
  unit,
  initialTemplate = null,
  onToggleUnit,
  onClose,
  onSaveTemplate,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const isEditing = Boolean(initialTemplate);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState(initialTemplate?.name || 'New Template');
  const [items, setItems] = useState<TemplateExercise[]>(() =>
    initialTemplate?.exercises
      ? initialTemplate.exercises.map((ex) => ({
          ...ex,
          sets: hydrateTemplateExerciseSets(ex, workouts),
        }))
      : [],
  );

  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showTitleMenu, setShowTitleMenu] = useState(false);
  const [openExerciseMenuIdx, setOpenExerciseMenuIdx] = useState<number | null>(null);
  const [editingRestTarget, setEditingRestTarget] = useState<{
    exIdx: number;
    setIdx: number;
  } | null>(null);

  const exerciseMap = useMemo(() => {
    const m = new Map<string, ExerciseDefinition>();
    exercises.forEach((e) => m.set(e.id, e));
    return m;
  }, [exercises]);

  const handleAddExercises = (chosen: ExerciseDefinition[]) => {
    setItems((prev) => [
      ...prev,
      ...chosen.map((def, offset) => {
        const prevSets = getPreviousSetsForExercise(def.id, workouts);
        const defaultRest = def.defaultRestSeconds || 120;
        const count = Math.max(3, prevSets.length || 0);
        const sets: TemplateSetSpec[] = Array.from({ length: count }, (_, i) => ({
          id: `tset_${Date.now()}_${offset}_${i}`,
          weightKg: prevSets[i]?.weightKg ?? 0,
          reps: prevSets[i]?.reps ?? 10,
          isWarmup: prevSets[i]?.isWarmup ?? false,
          restSeconds: defaultRest,
        }));
        return {
          exerciseId: def.id,
          exerciseName: def.name,
          targetSets: sets.length,
          targetRepsMin: 8,
          targetRepsMax: 12,
          restSeconds: defaultRest,
          sets,
        };
      }),
    ]);
    setShowPicker(false);
  };

  const handleUpdateSet = (exIdx: number, setIdx: number, patch: Partial<TemplateSetSpec>) => {
    setItems((prev) =>
      prev.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const currentSets = ex.sets || [];
        const nextSets = currentSets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s));
        return {
          ...ex,
          sets: nextSets,
          targetSets: nextSets.length,
        };
      }),
    );
  };

  const handleAddSet = (exIdx: number) => {
    setItems((prev) =>
      prev.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const currentSets = ex.sets || [];
        const last = currentSets[currentSets.length - 1];
        const nextSets: TemplateSetSpec[] = [
          ...currentSets,
          {
            id: `tset_${Date.now()}_${currentSets.length}`,
            weightKg: last ? last.weightKg : 0,
            reps: last ? last.reps : ex.targetRepsMin || 10,
            isWarmup: false,
            restSeconds: ex.restSeconds || 120,
          },
        ];
        return {
          ...ex,
          sets: nextSets,
          targetSets: nextSets.length,
        };
      }),
    );
  };

  const handleDeleteSet = (exIdx: number, setIdx: number) => {
    setItems((prev) =>
      prev.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const nextSets = (ex.sets || []).filter((_, si) => si !== setIdx);
        return {
          ...ex,
          sets: nextSets,
          targetSets: Math.max(1, nextSets.length),
        };
      }),
    );
    if (editingRestTarget?.exIdx === exIdx) {
      setEditingRestTarget(null);
    }
  };

  const handleDeleteRestPause = (exIdx: number, setIdx: number) => {
    handleUpdateSet(exIdx, setIdx, { restSeconds: null });
    if (editingRestTarget?.exIdx === exIdx && editingRestTarget?.setIdx === setIdx) {
      setEditingRestTarget(null);
    }
  };

  const handleSetExerciseDefaultRest = (exIdx: number, seconds: number) => {
    setItems((prev) =>
      prev.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        return {
          ...ex,
          restSeconds: seconds,
          sets: (ex.sets || []).map((s) =>
            s.restSeconds === null ? s : { ...s, restSeconds: seconds },
          ),
        };
      }),
    );
  };

  const handleRestoreExerciseRests = (exIdx: number) => {
    setItems((prev) =>
      prev.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const rest = ex.restSeconds || 120;
        return {
          ...ex,
          sets: (ex.sets || []).map((s) => ({ ...s, restSeconds: rest })),
        };
      }),
    );
  };

  const handleRemoveExercise = (exIdx: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== exIdx));
    setOpenExerciseMenuIdx(null);
  };

  const handleSave = async () => {
    if (!title.trim() || items.length === 0) return;
    setSaving(true);
    try {
      const normalized: TemplateExercise[] = items.map((ex) => {
        const sets = ex.sets && ex.sets.length > 0 ? ex.sets : [];
        const repsList = sets.map((s) => s.reps).filter((r) => r > 0);
        const minReps = repsList.length > 0 ? Math.min(...repsList) : ex.targetRepsMin || 8;
        const maxReps = repsList.length > 0 ? Math.max(...repsList) : ex.targetRepsMax || 12;
        return {
          ...ex,
          targetSets: Math.max(1, sets.length || ex.targetSets),
          targetRepsMin: minReps,
          targetRepsMax: Math.max(minReps, maxReps),
          sets,
        };
      });

      await onSaveTemplate({
        name: title.trim(),
        folder: initialTemplate?.folder || 'My Templates',
        exercises: normalized,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#F6F6F3] dark:bg-black flex flex-col animate-atlas-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Template' : 'New Template'}
    >
      {/* Native iOS Frosted Sheet Top Bar */}
      <header className="sticky top-0 z-30 bg-white/88 dark:bg-black/90 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="px-4 py-3 max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[40px] rounded-xl bg-zinc-200/80 dark:bg-[#1C1C21] text-zinc-800 dark:text-white hover:opacity-80 flex items-center justify-center transition-opacity"
            aria-label="Schließen"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>

          <span className="text-[15px] font-bold text-zinc-900 dark:text-white tracking-tight">
            {isEditing ? 'Edit Template' : 'New Template'}
          </span>

          <button
            type="button"
            disabled={saving || !title.trim() || items.length === 0}
            onClick={handleSave}
            className="min-h-[36px] px-4 rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] hover:opacity-90 text-white text-sm font-bold disabled:opacity-40 transition-all active:scale-[0.98]"
          >
            {saving ? 'Speichert…' : 'Save'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="max-w-3xl mx-auto space-y-7 pb-16">
          {/* Template Title + Compact '...' Pill Button */}
          <div className="relative flex items-center gap-2.5">
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Template Name"
              maxLength={80}
              className="min-w-0 max-w-full bg-transparent font-display text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white focus:outline-none tracking-tight"
              style={{ width: `${Math.max(6, Math.min(28, title.length + 1))}ch` }}
            />
            <button
              type="button"
              onClick={() => setShowTitleMenu((prev) => !prev)}
              className="w-8 h-7 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 flex items-center justify-center shrink-0 transition-colors"
              aria-label="Template Optionen"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showTitleMenu && (
              <div className="absolute left-0 top-10 z-30 w-56 rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden py-1 animate-atlas-pop">
                <button
                  type="button"
                  onClick={() => {
                    setShowTitleMenu(false);
                    titleInputRef.current?.focus();
                    titleInputRef.current?.select();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                  Namen bearbeiten
                </button>
                {onToggleUnit && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleUnit(unit === 'kg' ? 'lbs' : 'kg');
                      setShowTitleMenu(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                  >
                    Einheit wechseln ({unit === 'kg' ? 'zu LBS' : 'zu KG'})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Exercise Sections (identical workout table structure + swipe-to-delete + rest pauses) */}
          {items.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Noch keine Übungen im Template
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tippe unten auf „Add Exercises“, um Übungen, Sätze und Satzpausen anzulegen.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {items.map((item, exIdx) => {
                const def = exerciseMap.get(item.exerciseId);
                const prevSets = getPreviousSetsForExercise(item.exerciseId, workouts);
                const sets = item.sets || [];
                const defaultRest = item.restSeconds || 120;
                const menuOpen = openExerciseMenuIdx === exIdx;

                return (
                  <section key={`${item.exerciseId}_${exIdx}`} className="space-y-2.5">
                    {/* Exercise Header: Blue Name Left, Blue Link & '...' Pills Right */}
                    <div className="relative flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => def && onInspectExercise(def)}
                        className="text-base sm:text-lg font-extrabold text-[#007AFF] dark:text-[#0A84FF] hover:underline text-left truncate"
                      >
                        {item.exerciseName}
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => def && onInspectExercise(def)}
                          className="w-9 h-7 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 flex items-center justify-center transition-colors"
                          title="3D Guide öffnen"
                          aria-label={`${item.exerciseName} Guide öffnen`}
                        >
                          <Link2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenExerciseMenuIdx(menuOpen ? null : exIdx)}
                          className="w-9 h-7 rounded-lg bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 flex items-center justify-center transition-colors"
                          aria-label={`${item.exerciseName} Optionen`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>

                      {menuOpen && (
                        <div className="absolute right-0 top-9 z-30 w-60 rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden py-1 animate-atlas-pop">
                          <div className="px-3.5 py-2 border-b border-zinc-200/70 dark:border-white/10">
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

                    {/* Table Column Headers: Set | Previous | kg | Reps | Lock */}
                    <div className="grid grid-cols-[44px_1fr_76px_76px_42px] gap-2 items-center text-xs sm:text-sm font-bold text-zinc-600 dark:text-zinc-200 px-0.5">
                      <span className="text-center">Set</span>
                      <span className="text-center">Previous</span>
                      <button
                        type="button"
                        onClick={() => onToggleUnit?.(unit === 'kg' ? 'lbs' : 'kg')}
                        className={`text-center font-bold ${
                          onToggleUnit
                            ? 'hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors'
                            : ''
                        }`}
                        title={onToggleUnit ? 'Zwischen KG und LBS wechseln' : undefined}
                      >
                        {unit}
                      </button>
                      <span className="text-center">Reps</span>
                      <span className="flex items-center justify-center text-zinc-700 dark:text-white">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {/* Set Rows & Swipeable Rest Pause Dividers */}
                    <div className="space-y-1.5">
                      {sets.map((s, setIdx) => {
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
                              onDelete={() => handleDeleteSet(exIdx, setIdx)}
                              deleteLabel="Delete"
                            >
                              <div className="grid grid-cols-[44px_1fr_76px_76px_42px] gap-2 items-center py-0.5 px-0.5 bg-[#F6F6F3] dark:bg-black">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSet(exIdx, setIdx, { isWarmup: !s.isWarmup })
                                  }
                                  className={`min-h-[38px] rounded-xl text-sm font-mono-num font-bold flex items-center justify-center transition-colors ${
                                    s.isWarmup
                                      ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                      : 'bg-zinc-200/80 dark:bg-[#1C1C21] text-zinc-900 dark:text-white'
                                  }`}
                                  title="Tippen für Aufwärmsatz (W)"
                                >
                                  {s.isWarmup ? 'W' : setIdx + 1}
                                </button>

                                <div className="text-center text-xs sm:text-sm font-mono-num font-semibold text-zinc-500 dark:text-zinc-300 truncate">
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
                                    handleUpdateSet(exIdx, setIdx, {
                                      weightKg: Number.isFinite(val)
                                        ? fromDisplayWeight(val, unit)
                                        : 0,
                                    });
                                  }}
                                  className="min-h-[38px] w-full rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/10 text-center text-sm sm:text-base font-mono-num font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
                                  aria-label={`Satz ${setIdx + 1} Gewicht`}
                                />

                                <input
                                  type="number"
                                  inputMode="numeric"
                                  value={s.reps > 0 ? s.reps : ''}
                                  placeholder={prev ? String(prev.reps) : '10'}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    handleUpdateSet(exIdx, setIdx, {
                                      reps: Number.isFinite(val) ? Math.max(0, val) : 0,
                                    });
                                  }}
                                  className="min-h-[38px] w-full rounded-xl bg-white dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/10 text-center text-sm sm:text-base font-mono-num font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
                                  aria-label={`Satz ${setIdx + 1} Wiederholungen`}
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSet(exIdx, setIdx, { isWarmup: !s.isWarmup })
                                  }
                                  className="min-h-[38px] rounded-xl bg-zinc-200/75 dark:bg-[#1C1C21] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors"
                                  title="Aufwärmsatz umschalten oder Zeile zum Löschen swipen"
                                  aria-label="Satzoption"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                              </div>
                            </SwipeableRow>

                            {/* Swipeable & Clickable Blue Rest Pause Row */}
                            {restVal !== null && (
                              <div>
                                <SwipeableRow
                                  onDelete={() => handleDeleteRestPause(exIdx, setIdx)}
                                  deleteLabel="Delete"
                                >
                                  <div className="flex items-center gap-3 px-0.5 py-1 bg-[#F6F6F3] dark:bg-black">
                                    <div className="flex-1 h-[2.5px] bg-[#007AFF]/70 dark:bg-[#0A84FF]/80 rounded-full" />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingRestTarget(
                                          isEditingRest ? null : { exIdx, setIdx },
                                        )
                                      }
                                      className="text-xs sm:text-sm font-mono-num font-bold text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 px-1.5 py-0.5 rounded-md transition-opacity"
                                      title="Tippen zum Ändern oder swipen zum Löschen"
                                    >
                                      {formatDuration(restVal)}
                                    </button>
                                    <div className="flex-1 h-[2.5px] bg-[#007AFF]/70 dark:bg-[#0A84FF]/80 rounded-full" />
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
                                            handleUpdateSet(exIdx, setIdx, { restSeconds: sec });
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

                    {/* + Add Set (2:00) */}
                    <button
                      type="button"
                      onClick={() => handleAddSet(exIdx)}
                      className="w-full min-h-[40px] rounded-xl bg-zinc-200/80 dark:bg-[#1C1C21] hover:opacity-85 text-sm font-bold text-zinc-900 dark:text-white transition-opacity"
                    >
                      + Add Set ({formatDuration(defaultRest)})
                    </button>
                  </section>
                );
              })}
            </div>
          )}

          {/* Full-width Add Exercises button */}
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="w-full min-h-[46px] rounded-xl bg-[#007AFF]/12 dark:bg-[#0A84FF]/16 hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/24 text-[#007AFF] dark:text-[#0A84FF] font-bold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Add Exercises
          </button>
        </div>
      </div>

      {showPicker && (
        <AddExercisesSheet
          exercises={exercises}
          workouts={workouts}
          unit={unit}
          onClose={() => setShowPicker(false)}
          onAddSelected={handleAddExercises}
          onInspectExercise={onInspectExercise}
          onCreateCustomExercise={onCreateCustomExercise}
        />
      )}
    </div>
  );
};
