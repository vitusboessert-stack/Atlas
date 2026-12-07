import React, { useState } from 'react';
import { MoreHorizontal, Plus, Trash2, X } from 'lucide-react';
import { AddExercisesSheet } from './AddExercisesSheet';
import type {
  CustomExercise,
  ExerciseDefinition,
  TemplateExercise,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';

interface NewTemplateSheetProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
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

export const NewTemplateSheet: React.FC<NewTemplateSheetProps> = ({
  exercises,
  workouts,
  unit,
  onClose,
  onSaveTemplate,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [title, setTitle] = useState('New Template');
  const [items, setItems] = useState<TemplateExercise[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAddExercises = (chosen: ExerciseDefinition[]) => {
    setItems((prev) => [
      ...prev,
      ...chosen.map((def) => ({
        exerciseId: def.id,
        exerciseName: def.name,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        restSeconds: def.defaultRestSeconds || 120,
      })),
    ]);
    setShowPicker(false);
  };

  const handleUpdateItem = (idx: number, patch: Partial<TemplateExercise>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!title.trim() || items.length === 0) return;
    setSaving(true);
    try {
      await onSaveTemplate({
        name: title.trim(),
        folder: 'My Templates',
        exercises: items,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="New Template"
    >
      {/* Top Bar matching Screenshot 2: [×]   New Template   [Save] */}
      <header className="sticky top-0 z-20 bg-black border-b border-white/10 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-9 rounded-xl bg-[#1C1C21] text-white hover:bg-[#27272E] flex items-center justify-center"
            aria-label="Schließen"
          >
            <X className="w-4 h-4" />
          </button>

          <span className="text-sm font-bold text-white">New Template</span>

          <button
            type="button"
            disabled={saving || !title.trim() || items.length === 0}
            onClick={handleSave}
            className="min-h-[36px] px-4 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white text-sm font-bold disabled:opacity-40 transition-colors"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </header>

      {/* Main Content matching Screenshot 2 */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Template Name"
              maxLength={80}
              className="flex-1 min-w-0 bg-transparent font-display text-3xl font-bold text-white focus:outline-none border-b border-transparent focus:border-white/20 pb-0.5"
            />
            <span className="w-8 h-7 rounded-lg bg-[#0A84FF]/18 text-[#0A84FF] flex items-center justify-center shrink-0">
              <MoreHorizontal className="w-4 h-4" />
            </span>
          </div>

          {/* Added Exercises List */}
          {items.length > 0 && (
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div
                  key={`${item.exerciseId}_${idx}`}
                  className="rounded-2xl bg-[#111114] border border-white/10 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const def = exercises.find((e) => e.id === item.exerciseId);
                        if (def) onInspectExercise(def);
                      }}
                      className="text-base font-bold text-[#0A84FF] hover:underline text-left truncate"
                    >
                      {item.exerciseName}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-[#1C1C21] text-zinc-400 hover:text-[#FF3B30] flex items-center justify-center"
                      aria-label={`${item.exerciseName} entfernen`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Sätze</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={item.targetSets}
                        onChange={(e) =>
                          handleUpdateItem(idx, {
                            targetSets: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="w-full min-h-[36px] rounded-lg bg-[#1C1C21] border border-white/10 text-center text-sm font-mono-num text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Min Reps</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={item.targetRepsMin}
                        onChange={(e) =>
                          handleUpdateItem(idx, {
                            targetRepsMin: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="w-full min-h-[36px] rounded-lg bg-[#1C1C21] border border-white/10 text-center text-sm font-mono-num text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Max Reps</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={item.targetRepsMax}
                        onChange={(e) =>
                          handleUpdateItem(idx, {
                            targetRepsMax: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="w-full min-h-[36px] rounded-lg bg-[#1C1C21] border border-white/10 text-center text-sm font-mono-num text-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Full-width Add Exercises button matching Screenshot 2 */}
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="w-full min-h-[44px] rounded-xl bg-[#0A84FF]/18 hover:bg-[#0A84FF]/28 text-[#0A84FF] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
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
