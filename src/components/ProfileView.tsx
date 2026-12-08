import React, { useRef, useState } from 'react';
import { Camera, Download, FileSpreadsheet, FileText, LogOut, Moon, Ruler, Sun, Upload } from 'lucide-react';
import { AtlasLogo } from './AtlasLogo';
import type {
  BodyMeasurement,
  ExerciseDefinition,
  FitnessGoal,
  UserProfile,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import type { AtlasTheme } from '../lib/localStore';
import { formatWeight } from '../lib/units';
import {
  exportWorkoutsToExcel,
  exportWorkoutsToPDF,
  parseExcelWorkouts,
} from '../lib/exportImport';

interface ProfileViewProps {
  profile: UserProfile;
  measurements: BodyMeasurement[];
  workouts: WorkoutLog[];
  exercises: ExerciseDefinition[];
  unit: WeightUnit;
  theme: AtlasTheme;
  onChangeTheme: (next: AtlasTheme) => void;
  onUpdateProfile: (updates: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onImportWorkouts: (items: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[]) => Promise<void>;
  onSignOut: () => void;
}

const GOAL_LABELS: Record<FitnessGoal, string> = {
  strength: 'Maximalkraft (3–6 Wdh.)',
  hypertrophy: 'Hypertrophie (6–14 Wdh.)',
  recomposition: 'Kraft & Athletik (6–12 Wdh.)',
  endurance: 'Kraftausdauer (12–18 Wdh.)',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  measurements,
  workouts,
  exercises,
  unit,
  theme,
  onChangeTheme,
  onUpdateProfile,
  onImportWorkouts,
  onSignOut,
}) => {
  const latest = measurements[0];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const totalVolumeKg = workouts.reduce((sum, w) => sum + (w.totalVolumeKg || 0), 0);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - minSide) / 2,
          (img.height - minSide) / 2,
          minSide,
          minSide,
          0,
          0,
          180,
          180,
        );
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        await onUpdateProfile({
          ...profile,
          preferredUnit: unit,
          avatarDataUrl: dataUrl,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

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
    <div className="space-y-6 pb-10 animate-atlas-fade">
      {/* Header (stands alone) */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Profil & Maße
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Athletendaten, Körpermaße & Fitnessziel
        </p>
      </div>

      {/* Athlete Card + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 flex items-center gap-4 shadow-xs dark:shadow-none">
          <div className="relative shrink-0">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.displayName}
                className="w-16 h-16 rounded-full object-cover border border-zinc-200 dark:border-white/20"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-zinc-900 dark:bg-black border border-zinc-200 dark:border-white/15 flex items-center justify-center">
                <AtlasLogo size={36} />
              </div>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center justify-center border-2 border-white dark:border-[#111114]"
              aria-label="Profilbild ändern"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-zinc-900 dark:text-white truncate">
              {profile.displayName}
            </h2>
            <p className="text-xs text-[#007AFF] dark:text-[#0A84FF] font-medium mt-0.5 truncate">
              {GOAL_LABELS[profile.fitnessGoal]} · {profile.weeklyTargetDays}× / Woche
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 grid grid-cols-2 gap-4 shadow-xs dark:shadow-none">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Workouts</p>
            <p className="text-2xl font-bold font-mono-num text-zinc-900 dark:text-white mt-1">
              {workouts.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Gesamtvolumen</p>
            <p className="text-2xl font-bold font-mono-num text-zinc-900 dark:text-white mt-1">
              {formatWeight(totalVolumeKg, unit)}
            </p>
          </div>
        </div>
      </div>

      {/* Appearance (iOS Segmented Theme Control: Dark / Light) */}
      <section className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-3 shadow-xs dark:shadow-none">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">Erscheinungsbild</h2>
        <div className="inline-flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-[#1C1C21] border border-zinc-200/80 dark:border-white/10">
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`min-h-[34px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              theme === 'dark'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Dunkel
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`min-h-[34px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              theme === 'light'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Hell
          </button>
        </div>
      </section>

      {/* Measurements Overview */}
      <section className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-4 shadow-xs dark:shadow-none">
        <div className="flex items-center gap-2.5">
          <Ruler className="w-5 h-5 text-[#007AFF] dark:text-[#0A84FF]" />
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Körpermaße</h2>
        </div>

        {latest ? (
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Körpergewicht" value={formatWeight(latest.weightKg, unit)} />
            <StatTile label="Größe" value={`${latest.heightCm} cm`} />
          </div>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Noch keine Körpermaße hinterlegt.
          </p>
        )}
      </section>

      {/* Compact Data Export & Import */}
      <section className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-3 shadow-xs dark:shadow-none">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Trainingsdaten Export & Import
            </h2>
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Excel (.xlsx) & PDF</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => exportWorkoutsToExcel(workouts, measurements, profile, unit)}
            className="min-h-[44px] px-4 rounded-xl bg-[#F6F6F3] dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/10 hover:border-[#30D158]/50 text-xs font-semibold text-zinc-900 dark:text-white flex items-center justify-center gap-2 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#30D158]" />
            Excel Export (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => exportWorkoutsToPDF(workouts, measurements, profile, unit)}
            className="min-h-[44px] px-4 rounded-xl bg-[#F6F6F3] dark:bg-[#1C1C21] border border-zinc-200 dark:border-white/10 hover:border-[#FF3B30]/50 text-xs font-semibold text-zinc-900 dark:text-white flex items-center justify-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4 text-[#FF3B30]" />
            PDF Export (.pdf)
          </button>

          <button
            type="button"
            disabled={importing}
            onClick={() => importRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-[#007AFF]/12 dark:bg-[#0A84FF]/15 border border-[#007AFF]/30 dark:border-[#0A84FF]/35 hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/25 text-xs font-semibold text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Importiert…' : 'Excel Import (.xlsx)'}
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {importStatus && <p className="text-xs text-[#30D158] font-medium">{importStatus}</p>}
        {importError && <p className="text-xs text-[#FF3B30] font-medium">{importError}</p>}
      </section>

      {/* Sign Out at bottom of page */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#16161A] border border-zinc-200/80 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/25 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center gap-2 transition-colors shadow-xs dark:shadow-none"
        >
          <LogOut className="w-4 h-4" />
          Abmelden
        </button>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200/70 dark:border-white/5 p-3">
    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{label}</p>
    <p className="text-base font-bold font-mono-num text-zinc-900 dark:text-white mt-0.5">
      {value}
    </p>
  </div>
);
