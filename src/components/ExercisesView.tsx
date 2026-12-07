import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search, X } from 'lucide-react';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import type {
  BodyPart,
  CustomExercise,
  EquipmentCategory,
  ExerciseDefinition,
  FitnessGoal,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { calculateProgressiveOverload, getPreviousSetsForExercise } from '../lib/overload';
import { formatWeight } from '../lib/units';

interface ExercisesViewProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  goal: FitnessGoal;
  onSelectExercise: (ex: ExerciseDefinition) => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
  pickerMode?: boolean;
  onPickExercise?: (ex: ExerciseDefinition) => void;
}

const BODY_PARTS: ('All' | BodyPart)[] = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Legs',
  'Arms',
  'Core',
];

const CATEGORIES: ('All' | EquipmentCategory)[] = [
  'All',
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
];

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  exercises,
  workouts,
  unit,
  goal,
  onSelectExercise,
  onCreateCustomExercise,
  pickerMode = false,
  onPickExercise,
}) => {
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState<'All' | BodyPart>('All');
  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [sortAsc, setSortAsc] = useState(true);

  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBodyPart, setNewBodyPart] = useState<BodyPart>('Chest');
  const [newCategory, setNewCategory] = useState<EquipmentCategory>('Dumbbell');
  const [newTip, setNewTip] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = exercises.filter((ex) => {
      if (bodyPart !== 'All' && ex.bodyPart !== bodyPart) return false;
      if (category !== 'All' && ex.category !== category) return false;
      if (
        q &&
        !ex.name.toLowerCase().includes(q) &&
        !ex.bodyPart.toLowerCase().includes(q) &&
        !ex.primaryMuscle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );
    return list;
  }, [exercises, search, bodyPart, category, sortAsc]);

  const grouped = useMemo(() => {
    const map = new Map<string, ExerciseDefinition[]>();
    for (const ex of filtered) {
      const letter = ex.name.charAt(0).toUpperCase();
      const group = map.get(letter) || [];
      group.push(ex);
      map.set(letter, group);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await onCreateCustomExercise({
        name: newName.trim(),
        bodyPart: newBodyPart,
        category: newCategory,
        tips: newTip.trim()
          ? [newTip.trim()]
          : ['Kontrollierte Exzentrik, saubere Ausführung über den vollen Bewegungsradius.'],
      });
      setNewName('');
      setNewTip('');
      setShowNewModal(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {!pickerMode && (
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold tracking-tight">Exercises</h1>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="min-h-[40px] px-3.5 rounded-xl text-sm font-semibold text-[#0A84FF] hover:bg-[#0A84FF]/10 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Übung oder Muskelgruppe suchen…"
          className="w-full min-h-[44px] rounded-xl bg-[#16161A] border border-white/10 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#0A84FF]"
        />
      </div>

      {/* Filter Row matching Screenshot 2 */}
      <div className="flex items-center gap-2">
        <select
          value={bodyPart}
          onChange={(e) => setBodyPart(e.target.value as 'All' | BodyPart)}
          className="flex-1 min-h-[40px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-xs font-semibold text-white focus:outline-none"
          aria-label="Körperteil filtern"
        >
          {BODY_PARTS.map((bp) => (
            <option key={bp} value={bp}>
              {bp === 'All' ? 'Any Body Part' : bp}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'All' | EquipmentCategory)}
          className="flex-1 min-h-[40px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-xs font-semibold text-white focus:outline-none"
          aria-label="Equipment filtern"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'Any Category' : cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortAsc((s) => !s)}
          className="min-h-[40px] min-w-[44px] rounded-xl bg-[#1C1C21] border border-white/10 text-zinc-200 hover:text-white flex items-center justify-center"
          aria-label="Sortierung umkehren"
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      {/* Alphabetical List */}
      <div className="space-y-4">
        {grouped.length === 0 ? (
          <div className="rounded-2xl bg-[#111114] border border-white/10 p-8 text-center text-sm text-zinc-400">
            Keine Übungen für diesen Filter gefunden.
          </div>
        ) : (
          grouped.map(([letter, items]) => (
            <div key={letter} className="space-y-1">
              <div className="px-1 py-1 text-xs font-bold text-zinc-500 border-b border-white/10">
                {letter}
              </div>
              <div className="divide-y divide-white/8">
                {items.map((ex) => {
                  const prevSets = getPreviousSetsForExercise(ex.id, workouts);
                  const bestPrev = prevSets[0];
                  const overload = calculateProgressiveOverload(ex.id, workouts, goal, ex);

                  return (
                    <div
                      key={ex.id}
                      className="flex items-center gap-3 py-2.5 hover:bg-white/[0.03] rounded-xl px-1.5 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          pickerMode && onPickExercise ? onPickExercise(ex) : onSelectExercise(ex)
                        }
                        className="flex-1 min-w-0 flex items-center gap-3 text-left"
                      >
                        <ExerciseThumbnail
                          exerciseId={ex.id}
                          exerciseName={ex.name}
                          bodyPart={ex.bodyPart}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-white truncate">{ex.name}</p>
                            {overload?.isOverloadExpected && (
                              <span
                                className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#FF3B30] text-white text-[10px] font-black shrink-0"
                                title={overload.reason}
                              >
                                !
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 truncate">
                            {ex.bodyPart} · {ex.category}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          {bestPrev ? (
                            <span className="text-xs font-mono-num text-zinc-400">
                              {bestPrev.weightKg > 0
                                ? `${formatWeight(bestPrev.weightKg, unit)} (×${bestPrev.reps})`
                                : `${bestPrev.reps} reps`}
                            </span>
                          ) : (
                            <span className="text-xs text-zinc-600">—</span>
                          )}
                        </div>
                      </button>

                      {pickerMode && (
                        <button
                          type="button"
                          onClick={() => onSelectExercise(ex)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-[#1C1C21] text-[11px] font-semibold text-zinc-300 hover:text-white shrink-0"
                        >
                          Guide
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Custom Exercise Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="max-w-md w-full rounded-3xl bg-[#111114] border border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Neue Übung erstellen</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-[#1C1C21] flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Name der Übung</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="z. B. Cable Chest Press"
                className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Muskelgruppe</label>
                <select
                  value={newBodyPart}
                  onChange={(e) => setNewBodyPart(e.target.value as BodyPart)}
                  className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm text-white"
                >
                  {BODY_PARTS.filter((b) => b !== 'All').map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Equipment</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EquipmentCategory)}
                  className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm text-white"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Ausführungstipp</label>
              <textarea
                rows={2}
                value={newTip}
                onChange={(e) => setNewTip(e.target.value)}
                placeholder="Worauf achtest du bei dieser Übung besonders?"
                className="w-full rounded-xl bg-[#1C1C21] border border-white/10 p-3 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#1C1C21] text-sm text-zinc-300"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[44px] px-5 rounded-xl bg-[#0A84FF] text-sm font-semibold text-white"
              >
                {creating ? 'Erstellt…' : 'Erstellen'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
