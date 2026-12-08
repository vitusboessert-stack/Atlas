import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Check, HelpCircle, Plus, Search, X } from 'lucide-react';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import type {
  BodyPart,
  CustomExercise,
  EquipmentCategory,
  ExerciseDefinition,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { getPreviousSetsForExercise } from '../lib/overload';
import { formatWeight } from '../lib/units';

interface AddExercisesSheetProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  onClose: () => void;
  onAddSelected: (selected: ExerciseDefinition[]) => void;
  onInspectExercise: (ex: ExerciseDefinition) => void;
  onCreateCustomExercise: (
    ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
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

export const AddExercisesSheet: React.FC<AddExercisesSheetProps> = ({
  exercises,
  workouts,
  unit,
  onClose,
  onAddSelected,
  onInspectExercise,
  onCreateCustomExercise,
}) => {
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState<'All' | BodyPart>('All');
  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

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
    list.sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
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

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirmAdd = () => {
    const chosen = selectedIds
      .map((id) => exercises.find((e) => e.id === id))
      .filter((e): e is ExerciseDefinition => Boolean(e));
    if (chosen.length > 0) {
      onAddSelected(chosen);
    }
  };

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
          : ['Kontrollierte Exzentrik, sauberer Bewegungsradius.'],
      });
      setNewName('');
      setNewTip('');
      setShowNewModal(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Übungen hinzufügen"
    >
      <div className="w-full sm:max-w-xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-white/15 flex flex-col overflow-hidden shadow-2xl animate-atlas-sheet">
        {/* Top Action Bar */}
        <div className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-[#2A2A32] text-zinc-700 dark:text-zinc-200 hover:opacity-80 flex items-center justify-center"
              aria-label="Schließen"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="text-sm font-semibold text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              New
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleConfirmAdd}
              className={`min-h-[34px] px-3.5 rounded-xl text-sm font-bold transition-colors ${
                selectedIds.length > 0
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white hover:opacity-90'
                  : 'text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
              }`}
            >
              Add{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="px-4 pt-3 pb-2.5 space-y-2.5 border-b border-zinc-200/80 dark:border-white/10">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full min-h-[40px] rounded-xl bg-zinc-100 dark:bg-[#27272E] border border-zinc-200/70 dark:border-white/5 pl-10 pr-4 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={bodyPart}
              onChange={(e) => setBodyPart(e.target.value as 'All' | BodyPart)}
              className="flex-1 min-h-[36px] rounded-lg bg-zinc-100 dark:bg-[#27272E] px-2.5 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none"
              aria-label="Any Body Part"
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
              className="flex-1 min-h-[36px] rounded-lg bg-zinc-100 dark:bg-[#27272E] px-2.5 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none"
              aria-label="Any Category"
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
              className="min-h-[36px] min-w-[40px] rounded-lg bg-zinc-100 dark:bg-[#27272E] text-zinc-700 dark:text-zinc-200 hover:opacity-80 flex items-center justify-center"
              aria-label="Sortierung"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Alphabetical List */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
          {grouped.map(([letter, items]) => (
            <div key={letter}>
              <div className="py-1 text-xs font-bold text-zinc-400 border-b border-zinc-200/80 dark:border-white/10">
                {letter}
              </div>
              <div className="divide-y divide-zinc-200/60 dark:divide-white/8">
                {items.map((ex) => {
                  const prev = getPreviousSetsForExercise(ex.id, workouts)[0];
                  const isSelected = selectedIds.includes(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className={`flex items-center gap-3 py-2.5 px-1.5 rounded-xl transition-colors ${
                        isSelected
                          ? 'bg-[#007AFF]/12 dark:bg-[#0A84FF]/15'
                          : 'hover:bg-zinc-100/70 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelect(ex.id)}
                        className="flex-1 min-w-0 flex items-center gap-3 text-left"
                      >
                        <div className="relative">
                          <ExerciseThumbnail
                            exerciseId={ex.id}
                            exerciseName={ex.name}
                            bodyPart={ex.bodyPart}
                          />
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center justify-center border-2 border-white dark:border-[#18181D]">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                            {ex.name}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {ex.bodyPart} · {ex.category}
                          </p>
                        </div>
                        {prev && (
                          <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 shrink-0">
                            {prev.weightKg > 0
                              ? `${formatWeight(prev.weightKg, unit)} (×${prev.reps})`
                              : `${prev.reps} reps`}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectExercise(ex)}
                        className="w-8 h-8 rounded-lg bg-[#007AFF]/15 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 flex items-center justify-center shrink-0"
                        aria-label={`3D Anleitung für ${ex.name}`}
                        title="3D Form-Guide & Muskeln"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Custom Exercise Sub-Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-60 bg-black/60 dark:bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-white/15 p-5 space-y-4 shadow-2xl animate-atlas-pop"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                Neue Übung
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-[#27272E] flex items-center justify-center text-zinc-600 dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name der Übung"
              className="w-full min-h-[42px] rounded-xl bg-zinc-100 dark:bg-[#27272E] px-3 text-sm text-zinc-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newBodyPart}
                onChange={(e) => setNewBodyPart(e.target.value as BodyPart)}
                className="min-h-[42px] rounded-xl bg-zinc-100 dark:bg-[#27272E] px-3 text-sm text-zinc-900 dark:text-white"
              >
                {BODY_PARTS.filter((b) => b !== 'All').map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as EquipmentCategory)}
                className="min-h-[42px] rounded-xl bg-zinc-100 dark:bg-[#27272E] px-3 text-sm text-zinc-900 dark:text-white"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={newTip}
              onChange={(e) => setNewTip(e.target.value)}
              placeholder="Ausführungstipp (optional)"
              className="w-full rounded-xl bg-zinc-100 dark:bg-[#27272E] p-3 text-sm text-zinc-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[40px] px-4 rounded-xl bg-zinc-100 dark:bg-[#27272E] text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[40px] px-4 rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] text-xs font-bold text-white"
              >
                {creating ? 'Speichert…' : 'Speichern'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
