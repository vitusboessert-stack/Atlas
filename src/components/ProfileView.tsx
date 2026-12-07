import React, { useRef, useState } from 'react';
import { Camera, Plus, Ruler, Save, Target } from 'lucide-react';
import { AtlasLogo } from './AtlasLogo';
import type {
  BodyMeasurement,
  FitnessGoal,
  UserProfile,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { formatWeight, fromDisplayWeight, toDisplayWeight } from '../lib/units';

interface ProfileViewProps {
  profile: UserProfile;
  measurements: BodyMeasurement[];
  workouts: WorkoutLog[];
  unit: WeightUnit;
  onUpdateProfile: (updates: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onAddMeasurement: (m: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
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
  unit,
  onUpdateProfile,
  onAddMeasurement,
}) => {
  const latest = measurements[0];
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(profile.fitnessGoal);
  const [weeklyTargetDays, setWeeklyTargetDays] = useState(profile.weeklyTargetDays);
  const [targetBench, setTargetBench] = useState(
    profile.targetBenchKg ? String(toDisplayWeight(profile.targetBenchKg, unit)) : '100',
  );
  const [targetSquat, setTargetSquat] = useState(
    profile.targetSquatKg ? String(toDisplayWeight(profile.targetSquatKg, unit)) : '140',
  );
  const [targetDeadlift, setTargetDeadlift] = useState(
    profile.targetDeadliftKg ? String(toDisplayWeight(profile.targetDeadliftKg, unit)) : '170',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // New measurement modal/inline state
  const [showAddMeas, setShowAddMeas] = useState(false);
  const [mHeight, setMHeight] = useState(String(latest?.heightCm || 180));
  const [mWeight, setMWeight] = useState(
    latest?.weightKg ? String(toDisplayWeight(latest.weightKg, unit)) : '80',
  );
  const [mBodyFat, setMBodyFat] = useState(latest?.bodyFatPct ? String(latest.bodyFatPct) : '');
  const [mChest, setMChest] = useState(latest?.chestCm ? String(latest.chestCm) : '');
  const [mWaist, setMWaist] = useState(latest?.waistCm ? String(latest.waistCm) : '');
  const [mArm, setMArm] = useState(latest?.armCm ? String(latest.armCm) : '');
  const [mThigh, setMThigh] = useState(latest?.thighCm ? String(latest.thighCm) : '');
  const [savingMeas, setSavingMeas] = useState(false);

  const totalVolumeKg = workouts.reduce((sum, w) => sum + (w.totalVolumeKg || 0), 0);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setSavedNotice(false);
    try {
      await onUpdateProfile({
        displayName: displayName.trim() || profile.displayName,
        email: profile.email,
        avatarDataUrl: profile.avatarDataUrl,
        preferredUnit: unit,
        fitnessGoal,
        experienceLevel: profile.experienceLevel,
        weeklyTargetDays,
        targetBenchKg: fromDisplayWeight(Number(targetBench) || 0, unit),
        targetSquatKg: fromDisplayWeight(Number(targetSquat) || 0, unit),
        targetDeadliftKg: fromDisplayWeight(Number(targetDeadlift) || 0, unit),
        onboardingCompleted: true,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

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

  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeas(true);
    try {
      await onAddMeasurement({
        recordedAt: new Date().toISOString(),
        heightCm: Number(mHeight) || 180,
        weightKg: fromDisplayWeight(Number(mWeight) || 75, unit),
        bodyFatPct: Number(mBodyFat) > 0 ? Number(mBodyFat) : undefined,
        chestCm: Number(mChest) > 0 ? Number(mChest) : undefined,
        waistCm: Number(mWaist) > 0 ? Number(mWaist) : undefined,
        armCm: Number(mArm) > 0 ? Number(mArm) : undefined,
        thighCm: Number(mThigh) > 0 ? Number(mThigh) : undefined,
      });
      setShowAddMeas(false);
    } finally {
      setSavingMeas(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Profil & Maße</h1>
        <p className="text-sm text-zinc-400">Athletendaten, Körpermaße & Kraftziele</p>
      </div>

      {/* Athlete Card + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl bg-[#111114] border border-white/10 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative shrink-0">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover border border-white/20"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-black border border-white/15 flex items-center justify-center">
                <AtlasLogo size={44} />
              </div>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#0A84FF] text-white flex items-center justify-center border-2 border-[#111114]"
              aria-label="Profilbild ändern"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <h2 className="text-xl font-bold truncate">{profile.displayName}</h2>
            <p className="text-xs text-zinc-400 truncate">{profile.email}</p>
            <p className="text-xs text-[#0A84FF] font-medium pt-1">
              {GOAL_LABELS[profile.fitnessGoal]} · {profile.weeklyTargetDays}× / Woche
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-zinc-400">Workouts</p>
            <p className="text-2xl font-bold font-mono-num mt-1">{workouts.length}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Gesamtvolumen</p>
            <p className="text-2xl font-bold font-mono-num mt-1">
              {formatWeight(totalVolumeKg, unit)}
            </p>
          </div>
        </div>
      </div>

      {/* Measurements Section */}
      <section className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-5 h-5 text-[#0A84FF]" />
            <h2 className="text-lg font-bold">Körpermaße</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddMeas((v) => !v)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0A84FF]/15 text-[#0A84FF] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#0A84FF]/25"
          >
            <Plus className="w-4 h-4" />
            Neuer Eintrag
          </button>
        </div>

        {latest ? (
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Körpergewicht" value={formatWeight(latest.weightKg, unit)} />
            <StatTile label="Größe" value={`${latest.heightCm} cm`} />
          </div>
        ) : (
          <p className="text-sm text-zinc-400">Noch keine Körpermaße hinterlegt.</p>
        )}

        {showAddMeas && (
          <form
            onSubmit={handleSaveMeasurement}
            className="pt-4 border-t border-white/10 space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <InputBox label={`Gewicht (${unit})`} value={mWeight} onChange={setMWeight} />
              <InputBox label="Größe (cm)" value={mHeight} onChange={setMHeight} />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddMeas(false)}
                className="min-h-[40px] px-4 rounded-xl bg-[#1C1C21] text-xs font-medium text-zinc-300"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={savingMeas}
                className="min-h-[40px] px-4 rounded-xl bg-[#30D158] text-black text-xs font-bold"
              >
                {savingMeas ? 'Speichern…' : 'Messung speichern'}
              </button>
            </div>
          </form>
        )}

        {measurements.length > 1 && (
          <div className="pt-3 border-t border-white/10">
            <p className="text-xs font-medium text-zinc-400 mb-2">Verlauf ({measurements.length})</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {measurements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-white/5 last:border-0"
                >
                  <span className="text-zinc-400">
                    {new Date(m.recordedAt).toLocaleDateString('de-DE', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="font-mono-num text-white">
                    {formatWeight(m.weightKg, unit)} · {m.heightCm} cm
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Goals & Preferences */}
      <section className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Target className="w-5 h-5 text-[#30D158]" />
          <h2 className="text-lg font-bold">Trainingsziele & Einstellungen</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputBox label="Athleten-Name" value={displayName} onChange={setDisplayName} type="text" />
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Trainingsfokus (Overload-Logik)</label>
            <select
              value={fitnessGoal}
              onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
              className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-[#0A84FF]"
            >
              <option value="hypertrophy">Muskelaufbau (Hypertrophie)</option>
              <option value="strength">Maximalkraft (Strength)</option>
              <option value="recomposition">Kraft & Athletik</option>
              <option value="endurance">Kraftausdauer</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Tage / Woche</label>
            <select
              value={weeklyTargetDays}
              onChange={(e) => setWeeklyTargetDays(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm font-mono-num text-white"
            >
              {[2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d}× / Woche
                </option>
              ))}
            </select>
          </div>
          <InputBox label={`Ziel Bank (${unit})`} value={targetBench} onChange={setTargetBench} />
          <InputBox label={`Ziel Squat (${unit})`} value={targetSquat} onChange={setTargetSquat} />
          <InputBox
            label={`Ziel Deadlift (${unit})`}
            value={targetDeadlift}
            onChange={setTargetDeadlift}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 items-center">
          <div className="col-span-2 sm:col-span-2 flex items-center">
            {savedNotice && <span className="text-xs text-[#30D158] font-medium">Gespeichert</span>}
          </div>
          <button
            type="button"
            disabled={savingProfile}
            onClick={handleSaveProfile}
            className="col-span-2 sm:col-start-3 sm:col-span-2 w-full min-h-[44px] px-5 rounded-xl bg-[#0A84FF] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0A84FF]/90 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Speichert…' : 'Änderungen speichern'}
          </button>
        </div>
      </section>

      <p className="text-center text-[11px] text-zinc-500 pb-2">
        <a
          href="https://repdb.co"
          target="_blank"
          rel="nofollow noreferrer"
          className="hover:text-zinc-300 underline-offset-2 hover:underline"
        >
          Exercise data by RepDB (repdb.co)
        </a>
      </p>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-[#18181D] border border-white/5 p-3">
    <p className="text-[11px] text-zinc-400">{label}</p>
    <p className="text-base font-bold font-mono-num text-white mt-0.5">{value}</p>
  </div>
);

const InputBox: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: 'number' | 'text';
}> = ({ label, value, onChange, type = 'number' }) => (
  <div>
    <label className="block text-xs text-zinc-400 mb-1.5">{label}</label>
    <input
      type={type}
      inputMode={type === 'number' ? 'decimal' : 'text'}
      step="0.5"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full min-h-[44px] rounded-xl bg-[#1C1C21] border border-white/10 px-3 text-sm font-mono-num text-white focus:outline-none focus:border-[#0A84FF]"
    />
  </div>
);
