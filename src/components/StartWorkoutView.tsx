import React, { useState } from 'react';
import { Clock, Folder, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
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
  onStartEmptyWorkout: () => void;
  onStartTemplateWorkout: (template: WorkoutTemplate) => void;
  onCreateTemplate: (tpl: {
    name: string;
    folder: string;
    exercises: TemplateExercise[];
  }) => Promise<void>;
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
  onStartEmptyWorkout,
  onStartTemplateWorkout,
  onCreateTemplate,
  onDeleteTemplate,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [showBuilder, setShowBuilder] = useState(false);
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
    <div className="space-y-7 pb-12">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Start Workout</h1>
      </div>

      {/* Quick Start */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-white">Quick Start</h2>
        <button
          type="button"
          onClick={onStartEmptyWorkout}
          className="w-full min-h-[48px] rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 active:scale-[0.99] text-white font-semibold text-base transition-all"
        >
          Start an Empty Workout
        </button>
      </section>

      {/* Templates Header */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight">Templates</h2>
          <button
            type="button"
            onClick={() => setShowBuilder(true)}
            className="min-h-[36px] px-3.5 rounded-xl bg-[#0A84FF]/15 text-[#0A84FF] text-sm font-semibold flex items-center gap-1.5 hover:bg-[#0A84FF]/25"
          >
            <Plus className="w-4 h-4" />
            Template
          </button>
        </div>

        {/* My Templates */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">My Templates ({myTemplates.length})</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myTemplates.map((tpl) => {
              const overloadCount = countOverloadReady(tpl);
              return (
                <div
                  key={tpl.id}
                  className="relative rounded-2xl bg-[#111114] border border-white/12 p-4 flex flex-col justify-between gap-3 hover:border-white/25 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onStartTemplateWorkout(tpl)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white truncate">{tpl.name}</span>
                        {overloadCount > 0 && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-black text-[#FF3B30]"
                            title={`${overloadCount} Übung(en) mit Progressive Overload bereit`}
                          >
                            <span className="w-4 h-4 rounded bg-[#FF3B30] text-white flex items-center justify-center text-[10px]">
                              !
                            </span>
                            {overloadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1.5 line-clamp-3 leading-relaxed">
                        {tpl.exercises.map((e) => e.exerciseName).join(', ')}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMenuOpenId((id) => (id === tpl.id ? null : tpl.id))}
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-[#0A84FF]/15 text-[#0A84FF] flex items-center justify-center shrink-0"
                      aria-label="Template Optionen"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  {menuOpenId === tpl.id && (
                    <div className="absolute right-3 top-12 z-20 rounded-xl bg-[#1C1C21] border border-white/15 shadow-xl p-1.5 min-w-[150px]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpenId(null);
                          onStartTemplateWorkout(tpl);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10"
                      >
                        Workout starten
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpenId(null);
                          void onDeleteTemplate(tpl.id);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Löschen
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onStartTemplateWorkout(tpl)}
                    className="flex items-center gap-1.5 text-xs text-zinc-500 pt-1 text-left"
                  >
                    <Clock className="w-3.5 h-3.5" />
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
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Folder className="w-4 h-4 text-zinc-400" />
              Example Templates ({exampleTemplates.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {exampleTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onStartTemplateWorkout(tpl)}
                  className="text-left rounded-2xl bg-[#111114] border border-white/10 p-4 space-y-2 hover:border-[#0A84FF]/50 transition-colors"
                >
                  <p className="text-base font-bold text-white">{tpl.name}</p>
                  <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed">
                    {tpl.exercises.map((e) => e.exerciseName).join(', ')}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {showBuilder && (
        <NewTemplateSheet
          exercises={exercises}
          workouts={workouts}
          unit={unit}
          onClose={() => setShowBuilder(false)}
          onSaveTemplate={onCreateTemplate}
          onInspectExercise={onInspectExercise}
          onCreateCustomExercise={onCreateCustomExercise}
        />
      )}
    </div>
  );
};
