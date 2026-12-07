import React, { useRef, useState } from 'react';
import { Calendar, Clock, Download, FileSpreadsheet, FileText, Trash2, Upload } from 'lucide-react';
import type {
  BodyMeasurement,
  ExerciseDefinition,
  UserProfile,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { formatDuration, formatWeight } from '../lib/units';
import {
  exportWorkoutsToExcel,
  exportWorkoutsToPDF,
  parseExcelWorkouts,
} from '../lib/exportImport';

interface HistoryViewProps {
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  profile: UserProfile;
  exercises: ExerciseDefinition[];
  unit: WeightUnit;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onImportWorkouts: (items: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[]) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  workouts,
  measurements,
  profile,
  exercises,
  unit,
  onDeleteWorkout,
  onImportWorkouts,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError(null);
    setImportStatus(null);
    try {
      const parsed = await parseExcelWorkouts(file, exercises, unit);
      await onImportWorkouts(parsed);
      setImportStatus(`${parsed.length} Workout(s) erfolgreich importiert.`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import fehlgeschlagen.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">History & Export</h1>
        <p className="text-sm text-zinc-400">
          Alle protokollierten Krafttrainings, Excel-Import & PDF/Excel-Export
        </p>
      </div>

      {/* Export & Import Toolbar */}
      <section className="rounded-2xl bg-[#111114] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-white">Trainingsdaten Export & Import</h2>
          </div>
          <span className="text-xs text-zinc-500">Excel (.xlsx) & PDF</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => exportWorkoutsToExcel(workouts, measurements, profile, unit)}
            className="min-h-[44px] px-4 rounded-xl bg-[#1C1C21] border border-white/10 hover:border-[#30D158]/50 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#30D158]" />
            Excel Export (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => exportWorkoutsToPDF(workouts, measurements, profile, unit)}
            className="min-h-[44px] px-4 rounded-xl bg-[#1C1C21] border border-white/10 hover:border-[#FF3B30]/50 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4 text-[#FF3B30]" />
            PDF Export (.pdf)
          </button>

          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-[#0A84FF]/15 border border-[#0A84FF]/35 hover:bg-[#0A84FF]/25 text-xs font-semibold text-[#0A84FF] flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Importiert…' : 'Excel Import (.xlsx)'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {importStatus && (
          <p className="text-xs text-[#30D158] font-medium">{importStatus}</p>
        )}
        {importError && (
          <p className="text-xs text-[#FF3B30] font-medium">{importError}</p>
        )}
      </section>

      {/* Workout Logs List */}
      {workouts.length === 0 ? (
        <div className="rounded-2xl bg-[#111114] border border-white/10 p-10 text-center space-y-2">
          <p className="text-base font-bold text-white">Noch keine Workouts abgeschlossen</p>
          <p className="text-xs text-zinc-400">
            Starte dein erstes Training im Tab &quot;Start Workout&quot; oder importiere bestehende
            Trainingsdaten über Excel.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {workouts.map((w) => (
            <article
              key={w.id}
              className="rounded-2xl bg-[#111114] border border-white/10 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">{w.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-zinc-400 mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(w.finishedAt).toLocaleDateString('de-DE', {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="flex items-center gap-1 font-mono-num">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDuration(w.durationSeconds)}
                    </span>
                    <span className="font-mono-num text-zinc-300">
                      Volumen: {formatWeight(w.totalVolumeKg, unit)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onDeleteWorkout(w.id)}
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-[#1C1C21] text-zinc-500 hover:text-[#FF3B30] flex items-center justify-center"
                  aria-label={`${w.title} löschen`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-white/5 border-t border-white/10 pt-2">
                {w.exercises.map((ex, idx) => {
                  const completedSets = ex.sets.filter((s) => s.completed || s.reps > 0);
                  const bestSet = completedSets.reduce(
                    (best, curr) => (curr.weightKg > best.weightKg ? curr : best),
                    completedSets[0] || { weightKg: 0, reps: 0 },
                  );

                  return (
                    <div
                      key={`${ex.exerciseId}_${idx}`}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-200 truncate">
                          {completedSets.length} × {ex.exerciseName}
                        </p>
                      </div>
                      <span className="font-mono-num text-zinc-400 shrink-0">
                        Best:{' '}
                        {bestSet.weightKg > 0
                          ? `${formatWeight(bestSet.weightKg, unit)} × ${bestSet.reps}`
                          : `${bestSet.reps} reps`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
