import React, { useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react';
import { AtlasLogo } from './AtlasLogo';
import type {
  BodyMeasurement,
  ExperienceLevel,
  FitnessGoal,
  UserProfile,
  WeightUnit,
} from '../types/atlas';
import type { AtlasTheme } from '../lib/localStore';
import { fromDisplayWeight, toDisplayWeight } from '../lib/units';

interface OnboardingFlowProps {
  theme: AtlasTheme;
  onChangeTheme: (next: AtlasTheme) => void;
  onCompleteOnboarding: (
    profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
    initialMeasurement: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

const GOAL_OPTIONS: { id: FitnessGoal; title: string; subtitle: string }[] = [
  {
    id: 'hypertrophy',
    title: 'Muskelaufbau',
    subtitle: 'Hypertrophie · 6–14 Wdh.',
  },
  {
    id: 'strength',
    title: 'Maximalkraft',
    subtitle: 'Strength · 3–6 Wdh.',
  },
  {
    id: 'recomposition',
    title: 'Kraft & Athletik',
    subtitle: 'Rekomposition · 6–12 Wdh.',
  },
  {
    id: 'endurance',
    title: 'Kraftausdauer',
    subtitle: 'Ausdauer · 12–18 Wdh.',
  },
];

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 180;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Bild konnte nicht geladen werden'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden'));
    reader.readAsDataURL(file);
  });
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  theme,
  onChangeTheme,
  onCompleteOnboarding,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 1: Username & Avatar
  const [displayName, setDisplayName] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string>('');
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>('kg');

  // Step 2: Measurements (Height & Weight)
  const [heightCm, setHeightCm] = useState<string>('180');
  const [weightInput, setWeightInput] = useState<string>('80');

  // Step 3: Fitness Goals
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('hypertrophy');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('intermediate');
  const [weeklyTargetDays, setWeeklyTargetDays] = useState<number>(4);

  const handleUnitToggle = (nextUnit: WeightUnit) => {
    if (nextUnit === preferredUnit) return;
    const wKg = fromDisplayWeight(Number(weightInput) || 0, preferredUnit);
    setPreferredUnit(nextUnit);
    if (wKg > 0) setWeightInput(String(toDisplayWeight(wKg, nextUnit)));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFormError(null);
      const resized = await resizeImageToDataUrl(file);
      setAvatarDataUrl(resized);
    } catch {
      setFormError('Profilbild konnte nicht verarbeitet werden.');
    }
  };

  const handleNextFromName = () => {
    if (!displayName.trim()) {
      setFormError('Bitte gib deinen Benutzernamen ein.');
      return;
    }
    setFormError(null);
    setStep(2);
  };

  const handleFinish = async () => {
    const cleanName = displayName.trim();
    if (!cleanName) {
      setFormError('Bitte gib deinen Benutzernamen ein.');
      setStep(1);
      return;
    }

    const hCm = Number(heightCm) || 180;
    const wKg = fromDisplayWeight(Number(weightInput) || 80, preferredUnit);
    if (hCm < 100 || hCm > 250 || wKg < 30 || wKg > 300) {
      setFormError('Bitte gib realistische Werte für Größe und Gewicht ein.');
      setStep(2);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onCompleteOnboarding(
        {
          displayName: cleanName,
          email: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@atlas.local`,
          avatarDataUrl: avatarDataUrl || undefined,
          preferredUnit,
          fitnessGoal,
          experienceLevel,
          weeklyTargetDays,
          onboardingCompleted: true,
        },
        {
          recordedAt: new Date().toISOString(),
          heightCm: hCm,
          weightKg: wKg,
        },
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] dark:bg-black text-zinc-900 dark:text-white flex flex-col p-6 md:p-10 transition-colors">
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <AtlasLogo size={34} />
          <span className="font-display text-lg font-bold tracking-tight">Atlas</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors"
            aria-label={theme === 'dark' ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
            title={theme === 'dark' ? 'Hell' : 'Dunkel'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="flex items-center bg-white dark:bg-[#141418] border border-black/10 dark:border-white/10 rounded-xl p-0.5 shadow-xs">
            <button
              type="button"
              onClick={() => handleUnitToggle('kg')}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                preferredUnit === 'kg'
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              kg
            </button>
            <button
              type="button"
              onClick={() => handleUnitToggle('lbs')}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                preferredUnit === 'lbs'
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              lbs
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#111114] border border-black/10 dark:border-white/10 p-6 sm:p-7 shadow-sm space-y-6 animate-atlas-fade">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  if (num > 1 && !displayName.trim()) {
                    setFormError('Bitte gib zuerst deinen Benutzernamen ein.');
                    return;
                  }
                  setFormError(null);
                  setStep(num as 1 | 2 | 3);
                }}
                aria-label={`Schritt ${num}`}
                className={`h-1.5 rounded-full transition-colors ${
                  step >= num
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                    : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              />
            ))}
          </div>

          {formError && (
            <div className="rounded-xl bg-[#FF3B30]/10 dark:bg-[#FF3B30]/15 border border-[#FF3B30]/35 px-4 py-2.5 text-xs text-red-700 dark:text-red-200 font-medium">
              {formError}
            </div>
          )}

          {/* STEP 1: Username & Avatar */}
          {step === 1 && (
            <div className="space-y-6 animate-atlas-fade">
              <div>
                <h1 className="font-display text-2xl font-bold">Willkommen bei Atlas</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Gib deinen Benutzernamen ein und wähle optional ein Profilbild.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  {avatarDataUrl ? (
                    <img
                      src={avatarDataUrl}
                      alt="Profilbild"
                      className="w-16 h-16 rounded-full object-cover border border-black/15 dark:border-white/20 bg-zinc-100 dark:bg-zinc-900"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-[#1C1C21] border border-black/10 dark:border-white/15 flex items-center justify-center text-sm font-bold text-zinc-500 dark:text-zinc-400">
                      {displayName.trim().slice(0, 2).toUpperCase() || 'AT'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center justify-center border-2 border-white dark:border-[#111114]"
                    aria-label="Profilbild ändern"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Benutzername
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleNextFromName();
                    }}
                    placeholder="Dein Benutzername"
                    maxLength={80}
                    autoFocus
                    className="w-full min-h-[44px] rounded-xl bg-zinc-50 dark:bg-[#18181D] border border-black/10 dark:border-white/10 px-3.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextFromName}
                className="w-full min-h-[46px] rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-[0.99] transition-all"
              >
                Weiter
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: Measurements (Height & Weight) */}
          {step === 2 && (
            <div className="space-y-6 animate-atlas-fade">
              <div>
                <h1 className="font-display text-2xl font-bold">Körpermaße</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Größe und aktuelles Gewicht.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Größe (cm)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#18181D] border border-black/10 dark:border-white/10 px-3.5 text-base font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Gewicht ({preferredUnit})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#18181D] border border-black/10 dark:border-white/10 px-3.5 text-base font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[46px] px-4 rounded-xl bg-zinc-100 dark:bg-[#18181D] border border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300 text-sm font-medium flex items-center gap-1 hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Zurück
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-[0.99] transition-all"
                >
                  Weiter
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Minimal Fitness Goal */}
          {step === 3 && (
            <div className="space-y-6 animate-atlas-fade">
              <div>
                <h1 className="font-display text-2xl font-bold">Fitnessziel</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Steuert deine Progressive Overload Ziele.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {GOAL_OPTIONS.map((g) => {
                  const active = fitnessGoal === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setFitnessGoal(g.id)}
                      className={`text-left rounded-xl p-3.5 border transition-all ${
                        active
                          ? 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 border-[#007AFF] dark:border-[#0A84FF] text-zinc-900 dark:text-white'
                          : 'bg-zinc-50 dark:bg-[#18181D] border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-black/25 dark:hover:border-white/25'
                      }`}
                    >
                      <p className="text-sm font-semibold">{g.title}</p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {g.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="w-full min-h-[44px] rounded-xl bg-zinc-50 dark:bg-[#18181D] border border-black/10 dark:border-white/10 px-3 text-xs font-semibold text-zinc-900 dark:text-white"
                  >
                    <option value="beginner">Einsteiger</option>
                    <option value="intermediate">Fortgeschritten</option>
                    <option value="advanced">Erfahren</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Tage / Woche
                  </label>
                  <select
                    value={weeklyTargetDays}
                    onChange={(e) => setWeeklyTargetDays(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-zinc-50 dark:bg-[#18181D] border border-black/10 dark:border-white/10 px-3 text-xs font-mono-num font-semibold text-zinc-900 dark:text-white"
                  >
                    {[2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>
                        {d}× pro Woche
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[46px] px-4 rounded-xl bg-zinc-100 dark:bg-[#18181D] border border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300 text-sm font-medium flex items-center gap-1 hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Zurück
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinish}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#30D158] text-black font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-[#30D158]/90 active:scale-[0.99] transition-all disabled:opacity-50"
                >
                  {submitting ? 'Speichert…' : 'Starten'}
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
