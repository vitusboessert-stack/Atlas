import React, { useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { User } from 'firebase/auth';
import { AtlasLogo } from './AtlasLogo';
import type {
  BodyMeasurement,
  ExperienceLevel,
  FitnessGoal,
  UserProfile,
  WeightUnit,
} from '../types/atlas';
import { fromDisplayWeight, toDisplayWeight } from '../lib/units';

interface OnboardingFlowProps {
  authUser: User | null;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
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
  authUser,
  authLoading,
  authError,
  onGoogleSignIn,
  onCompleteOnboarding,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 1: Account & Profile
  const [displayName, setDisplayName] = useState(authUser?.displayName || '');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string>(authUser?.photoURL || '');
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>('kg');

  // Step 2: Measurements (Only Height & Weight)
  const [heightCm, setHeightCm] = useState<string>('180');
  const [weightInput, setWeightInput] = useState<string>('80');

  // Step 3: Fitness Goals
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('hypertrophy');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('intermediate');
  const [weeklyTargetDays, setWeeklyTargetDays] = useState<number>(4);

  const effectiveName = displayName || authUser?.displayName || '';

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

  const handleFinish = async () => {
    if (!authUser) return;
    const cleanName = effectiveName.trim();
    if (!cleanName) {
      setFormError('Bitte gib deinen Namen ein.');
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
          email: authUser.email || 'athlete@atlas.app',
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6">
        <AtlasLogo size={40} />
      </div>
    );
  }

  // Ultra-minimalist Google Sign-In screen: Logo ONLY top-left, single Google Sign-In action
  if (!authUser) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col p-6 md:p-10">
        <header className="w-full flex items-center">
          <div className="flex items-center gap-2.5">
            <AtlasLogo size={34} />
            <span className="font-display text-lg font-bold tracking-tight">Atlas</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center">
          <div className="max-w-sm w-full space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-bold tracking-tight">
                Willkommen bei Atlas
              </h1>
              <p className="text-sm text-zinc-400">
                Krafttraining & Progressive Overload. Melde dich an, um zu starten.
              </p>
            </div>

            {authError && (
              <div className="rounded-xl bg-[#FF3B30]/15 border border-[#FF3B30]/40 px-4 py-3 text-xs text-red-200">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full min-h-[50px] rounded-2xl bg-white text-black font-semibold text-sm flex items-center justify-center gap-3 hover:bg-zinc-200 active:scale-[0.99] transition-all"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              Mit Google anmelden
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Minimalist 3-Step Onboarding
  return (
    <div className="min-h-screen bg-black text-white flex flex-col p-6 md:p-10">
      <header className="w-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <AtlasLogo size={34} />
          <span className="font-display text-lg font-bold tracking-tight">Atlas</span>
        </div>

        <div className="flex items-center bg-[#141418] border border-white/10 rounded-xl p-0.5">
          <button
            type="button"
            onClick={() => handleUnitToggle('kg')}
            className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors ${
              preferredUnit === 'kg' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            kg
          </button>
          <button
            type="button"
            onClick={() => handleUnitToggle('lbs')}
            className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors ${
              preferredUnit === 'lbs' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            lbs
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full space-y-6">
          {/* Minimal 3-bar progress */}
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setStep(num as 1 | 2 | 3)}
                aria-label={`Schritt ${num}`}
                className={`h-1 rounded-full transition-colors ${
                  step >= num ? 'bg-[#0A84FF]' : 'bg-zinc-800'
                }`}
              />
            ))}
          </div>

          {formError && (
            <div className="rounded-xl bg-[#FF3B30]/15 border border-[#FF3B30]/40 px-4 py-2.5 text-xs text-red-200">
              {formError}
            </div>
          )}

          {/* STEP 1: Name & Avatar */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">Profil</h1>
                <p className="text-xs text-zinc-400 mt-1">Name und Profilbild festlegen.</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  {avatarDataUrl ? (
                    <img
                      src={avatarDataUrl}
                      alt="Profilbild"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border border-white/20 bg-zinc-900"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#141418] border border-white/15 flex items-center justify-center text-sm font-bold text-zinc-400">
                      {effectiveName.slice(0, 2).toUpperCase() || 'AT'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0A84FF] text-white flex items-center justify-center border-2 border-black"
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
                  <label className="block text-xs text-zinc-400 mb-1.5">Name</label>
                  <input
                    type="text"
                    value={effectiveName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Dein Name"
                    maxLength={80}
                    className="w-full min-h-[44px] rounded-xl bg-[#141418] border border-white/10 px-3.5 text-sm text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full min-h-[46px] rounded-xl bg-[#0A84FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#0A84FF]/90"
              >
                Weiter
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: Measurements (ONLY Height & Weight) */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">Körpermaße</h1>
                <p className="text-xs text-zinc-400 mt-1">Größe und aktuelles Gewicht.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Größe (cm)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl bg-[#141418] border border-white/10 px-3.5 text-base font-mono-num text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Gewicht ({preferredUnit})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl bg-[#141418] border border-white/10 px-3.5 text-base font-mono-num text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[46px] px-4 rounded-xl bg-[#141418] border border-white/10 text-zinc-300 text-sm font-medium flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Zurück
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0A84FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#0A84FF]/90"
                >
                  Weiter
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Minimal Fitness Goal */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">Fitnessziel</h1>
                <p className="text-xs text-zinc-400 mt-1">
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
                      className={`text-left rounded-xl p-3.5 border transition-colors ${
                        active
                          ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-white'
                          : 'bg-[#141418] border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <p className="text-sm font-semibold">{g.title}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{g.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="w-full min-h-[44px] rounded-xl bg-[#141418] border border-white/10 px-3 text-xs font-semibold text-white"
                  >
                    <option value="beginner">Einsteiger</option>
                    <option value="intermediate">Fortgeschritten</option>
                    <option value="advanced">Erfahren</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Tage / Woche</label>
                  <select
                    value={weeklyTargetDays}
                    onChange={(e) => setWeeklyTargetDays(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[#141418] border border-white/10 px-3 text-xs font-mono-num font-semibold text-white"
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
                  className="min-h-[46px] px-4 rounded-xl bg-[#141418] border border-white/10 text-zinc-300 text-sm font-medium flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Zurück
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinish}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#30D158] text-black font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-[#30D158]/90 disabled:opacity-50"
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
