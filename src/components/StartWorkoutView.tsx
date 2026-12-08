import React, { useState } from 'react';
import { Clock, Folder, MoreHorizontal, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { NewTemplateSheet } from './NewTemplateSheet';
import type {
  CustomExercise,
  ExerciseDefinition,
  FitnessGoal,
  TemplateExercise,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/atlas';
import { calculateProgressiveOverload } from '../lib/overload';

interface StartWorkoutViewProps {
  templates: WorkoutTemplate[];
  workouts: WorkoutLog[];
  exercises: ExerciseDefinition[];
  unit: WeightUnit;
  goal: FitnessGoal;
  onToggleUnit?: (next: WeightUnit) => void;
  onStartEmptyWorkout: () => void;
  onStartTemplateWorkout: (template: WorkoutTemplate) => void;
  onCreateTemplate: (tpl: {
    name: string;
    folder: string;
    exercises: TemplateExercise[];
  }) => Promise<void>;
  onUpdateTemplate: (
    templateId: string,
    tpl: {
      name: string;
      folder: string;
      exercises: TemplateExercise[];
    },
  ) => Promise<void>;
  onDeleteTemplate: (templateId: string) => Promise<void>;
  onInspectExercise: (ex: ExerciseDefinition) => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

function formatRelativeDate(iso?: string): string {
  if (!iso) return 'Noch nicht trainiert';
  const diffDays = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Heute';
  if (diffDays === 1) return 'Gestern';
  if (diffDays < 30) return `vor ${diffDays} Tagen`;
  return new Date(iso).toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const StartWorkoutView: React.FC<StartWorkoutViewProps> = ({
  templates,
  workouts,
  exercises,
  unit,
  goal,
  onToggleUnit,
  onStartEmptyWorkout,
  onStartTemplateWorkout,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const myTemplates = templates.filter((t) => (t.folder || 'My Templates') === 'My Templates');
  const exampleTemplates = templates.filter((t) => t.folder === 'Example Templates');

  const countOverloadReady = (tpl: WorkoutTemplate) => {
    let count = 0;
    for (const te of tpl.exercises) {
      const def = exercises.find((e) => e.id === te.exerciseId);
      const rec = calculateProgressiveOverload(te.exerciseId, workouts, goal, def);
      if (rec?.isOverloadExpected) count++;
    }
    return count;
  };

  return (
    <div className="space-y-8 pb-12 animate-atlas-fade">
      {/* iOS Large Title */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Start Workout
        </h1>
      </div>

      {/* Quick Start */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 px-0.5">
          Quick Start
        </h2>
        <button
          type="button"
          onClick={onStartEmptyWorkout}
          className="w-full min-h-[48px] rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] hover:opacity-92 active:scale-[0.99] text-white font-semibold text-[15px] transition-all shadow-sm shadow-[#007AFF]/20"
        >
          Start an Empty Workout
        </button>
      </section>

      {/* Templates Header */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Templates
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingTemplate(null);
              setShowBuilder(true);
            }}
            className="min-h-[36px] px-3.5 rounded-xl bg-[#007AFF]/12 dark:bg-[#0A84FF]/15 text-[#007AFF] dark:text-[#0A84FF] text-sm font-semibold flex items-center gap-1.5 hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/25 transition-colors active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            Template
          </button>
        </div>

        {/* My Templates (No "Bearbeiten" header link; clean cards showing actual exercise count) */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200 px-0.5">
            My Templates <span className="text-zinc-400 font-mono-num">· {myTemplates.length}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {myTemplates.map((tpl) => {
              const overloadCount = countOverloadReady(tpl);
              const exCount = tpl.exercises.length;
              return (
                <div
                  key={tpl.id}
                  className="relative rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-4 flex flex-col justify-between gap-3 hover:border-zinc-300 dark:hover:border-white/25 transition-all shadow-xs dark:shadow-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onStartTemplateWorkout(tpl)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[17px] font-bold text-zinc-900 dark:text-white truncate">
                          {tpl.name}
                        </span>
                        {overloadCount > 0 && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-black text-[#FF3B30] shrink-0"
                            title={`${overloadCount} Übung(en) mit Progressive Overload bereit`}
                          >
                            <span className="w-4 h-4 rounded bg-[#FF3B30] text-white flex items-center justify-center text-[10px]">
                              !
                            </span>
                            {overloadCount}
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {exCount} {exCount === 1 ? 'Übung' : 'Übungen'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMenuOpenId((id) => (id === tpl.id ? null : tpl.id))}
                      className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#1C1C21] text-[#007AFF] dark:text-[#0A84FF] hover:bg-zinc-200/80 dark:hover:bg-[#27272E] flex items-center justify-center shrink-0 transition-colors"
                      aria-label="Template Optionen"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  {menuOpenId === tpl.id && (
                    <div className="absolute right-3 top-14 z-20 rounded-2xl bg-white/95 dark:bg-[#1C1C21]/95 backdrop-blur-xl border border-zinc-200 dark:border-white/15 shadow-xl p-1.5 min-w-[175px] animate-atlas-pop">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpenId(null);
                          onStartTemplateWorkout(tpl);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                        Workout starten
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpenId(null);
                          setEditingTemplate(tpl);
                          setShowBuilder(true);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                        Bearbeiten
                      </button>
                      <div className="my-1 border-t border-zinc-200/80 dark:border-white/10" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpenId(null);
                          void onDeleteTemplate(tpl.id);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center gap-2 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Löschen
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onStartTemplateWorkout(tpl)}
                    className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 pt-0.5 text-left"
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatRelativeDate(tpl.lastUsedAt)}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Example Templates */}
        {exampleTemplates.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-2 px-0.5">
              <Folder className="w-4 h-4 text-zinc-400" />
              Example Templates <span className="text-zinc-400 font-mono-num">· {exampleTemplates.length}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {exampleTemplates.map((tpl) => {
                const exCount = tpl.exercises.length;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onStartTemplateWorkout(tpl)}
                    className="text-left rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-4 space-y-1.5 hover:border-[#007AFF]/50 dark:hover:border-[#0A84FF]/50 transition-all shadow-xs dark:shadow-none active:scale-[0.99]"
                  >
                    <p className="text-[16px] font-bold text-zinc-900 dark:text-white">{tpl.name}</p>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {exCount} {exCount === 1 ? 'Übung' : 'Übungen'}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {tpl.exercises.map((e) => e.exerciseName).join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {showBuilder && (
        <NewTemplateSheet
          exercises={exercises}
          workouts={workouts}
          unit={unit}
          initialTemplate={editingTemplate}
          onToggleUnit={onToggleUnit}
          onClose={() => {
            setShowBuilder(false);
            setEditingTemplate(null);
          }}
          onSaveTemplate={async (tpl) => {
            if (editingTemplate) {
              await onUpdateTemplate(editingTemplate.id, tpl);
            } else {
              await onCreateTemplate(tpl);
            }
          }}
          onInspectExercise={onInspectExercise}
          onCreateCustomExercise={onCreateCustomExercise}
        />
      )}
    </div>
  );
};
