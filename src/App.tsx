import React, { useEffect, useMemo, useState } from 'react';
import { Dumbbell, Moon, Plus, Sun, TrendingUp } from 'lucide-react';
import { AtlasLogo } from './components/AtlasLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingFlow } from './components/OnboardingFlow';
import { StartWorkoutView } from './components/StartWorkoutView';
import { ExercisesView } from './components/ExercisesView';
import { ProgressView } from './components/ProgressView';
import { ProfileView } from './components/ProfileView';
import { ActiveWorkoutSheet } from './components/ActiveWorkoutSheet';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { EXERCISE_CATALOG } from './data/exercises';
import {
  addLocalMeasurement,
  clearLocalSession,
  createLocalCustomExercise,
  createLocalTemplate,
  deleteLocalTemplate,
  importLocalWorkoutsBatch,
  loadLocalCustomExercises,
  loadLocalMeasurements,
  loadLocalProfile,
  loadLocalTemplates,
  loadLocalTheme,
  loadLocalWorkouts,
  saveLocalProfile,
  saveLocalTheme,
  saveLocalWorkout,
  updateLocalPreferredUnit,
  updateLocalTemplate,
  type AtlasTheme,
} from './lib/localStore';
import {
  calculateProgressiveOverload,
  evaluateWorkoutPRs,
  getPreviousSetsForExercise,
} from './lib/overload';
import { formatDuration } from './lib/units';
import type {
  ActiveWorkoutDraft,
  BodyMeasurement,
  CustomExercise,
  ExerciseDefinition,
  LoggedExercise,
  TemplateExercise,
  UserProfile,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from './types/atlas';

type NavTab = 'profile' | 'start' | 'exercises' | 'progress';

const MinimizedWorkoutBar: React.FC<{
  draft: ActiveWorkoutDraft;
  onExpand: () => void;
}> = ({ draft, onExpand }) => {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
  );

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(
        Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000)),
      );
    }, 1000);
    return () => clearInterval(id);
  }, [draft.startedAt]);

  return (
    <button
      type="button"
      onClick={onExpand}
      className="fixed bottom-[70px] left-0 right-0 z-30 lg:bottom-4 lg:left-64 lg:right-0 lg:mx-auto lg:max-w-md lg:rounded-2xl bg-white/95 dark:bg-[#111114]/95 backdrop-blur-xl border-t lg:border border-black/10 dark:border-white/15 px-4 pt-2 pb-2.5 flex flex-col items-center justify-center hover:bg-zinc-50 dark:hover:bg-[#18181D] active:scale-[0.99] transition-all shadow-xl animate-atlas-sheet"
      aria-label={`Aktives Workout ${draft.title} öffnen`}
    >
      <span className="w-9 h-1 rounded-full bg-zinc-300 dark:bg-zinc-600 mb-1.5" aria-hidden="true" />
      <span className="text-sm font-bold text-zinc-900 dark:text-white leading-tight truncate max-w-full">
        {draft.title}
      </span>
      <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 mt-0.5">
        {formatDuration(elapsed)}
      </span>
    </button>
  );
};

function AtlasApp() {
  const [theme, setTheme] = useState<AtlasTheme>(() => {
    const initial = loadLocalTheme();
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', initial === 'dark');
    }
    return initial;
  });

  const [profile, setProfile] = useState<UserProfile | null>(() => loadLocalProfile());
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>(() => loadLocalMeasurements());
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(() => {
    const prof = loadLocalProfile();
    return prof ? loadLocalTemplates(prof.uid) : [];
  });
  const [workouts, setWorkouts] = useState<WorkoutLog[]>(() => loadLocalWorkouts());
  const [customExercises, setCustomExercises] = useState<CustomExercise[]>(() =>
    loadLocalCustomExercises(),
  );

  const [activeTab, setActiveTab] = useState<NavTab>('start');
  const [unit, setUnit] = useState<WeightUnit>(() => loadLocalProfile()?.preferredUnit || 'kg');

  // Active workout tracking state
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [workoutSheetOpen, setWorkoutSheetOpen] = useState(false);

  // Exercise guide & graphs detail modal
  const [inspectedExercise, setInspectedExercise] = useState<{
    ex: ExerciseDefinition;
    tab: 'guide' | 'graphs';
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveLocalTheme(theme);
  }, [theme]);

  const handleChangeTheme = (next: AtlasTheme) => {
    setTheme(next);
  };

  const allExercises = useMemo<ExerciseDefinition[]>(() => {
    const customMapped: ExerciseDefinition[] = customExercises.map((ce) => ({
      id: ce.id,
      name: ce.name,
      bodyPart: ce.bodyPart,
      category: ce.category,
      primaryMuscle: ce.bodyPart,
      secondaryMuscles: [],
      motionType: 'bench_press',
      tempo: '2-1-1-0',
      defaultRestSeconds: 120,
      incrementKg: 2.5,
      isCompound: true,
      tips: ce.tips,
      mistakes: [],
      isCustom: true,
    }));
    return [...EXERCISE_CATALOG, ...customMapped].sort((a, b) => a.name.localeCompare(b.name));
  }, [customExercises]);

  const handleCompleteOnboarding = async (
    newProfile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
    initialMeasurement: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>,
  ) => {
    const savedProfile = saveLocalProfile(newProfile);
    const createdMeas = addLocalMeasurement(savedProfile.uid, initialMeasurement);
    const seededTemplates = loadLocalTemplates(savedProfile.uid);

    setProfile(savedProfile);
    setUnit(savedProfile.preferredUnit);
    setMeasurements((prev) => [createdMeas, ...prev]);
    setTemplates(seededTemplates);
    setActiveTab('start');
  };

  const handleToggleUnit = (nextUnit: WeightUnit) => {
    setUnit(nextUnit);
    if (profile) {
      setProfile({ ...profile, preferredUnit: nextUnit });
      updateLocalPreferredUnit(nextUnit);
    }
  };

  const handleStartEmptyWorkout = () => {
    const hour = new Date().getHours();
    const label =
      hour < 11 ? 'Morning Workout' : hour < 16 ? 'Midday Workout' : 'Evening Workout';
    setActiveDraft({
      title: label,
      startedAt: new Date().toISOString(),
      exercises: [],
      notes: '',
    });
    setWorkoutSheetOpen(true);
  };

  const handleStartTemplateWorkout = (tpl: WorkoutTemplate) => {
    const goal = profile?.fitnessGoal || 'hypertrophy';
    const loggedExercises: LoggedExercise[] = tpl.exercises.map((te) => {
      const def = allExercises.find((e) => e.id === te.exerciseId);
      const prevSets = getPreviousSetsForExercise(te.exerciseId, workouts);
      const overload = calculateProgressiveOverload(te.exerciseId, workouts, goal, def);
      const customSets = te.sets && te.sets.length > 0 ? te.sets : null;

      const setsCount = customSets
        ? customSets.length
        : Math.max(1, te.targetSets);
      const fallbackPrev = prevSets[prevSets.length - 1];
      const sets = Array.from({ length: setsCount }, (_, i) => {
        const tplSet = customSets?.[i];
        const prev = prevSets[i] ?? fallbackPrev;
        const useOverload = Boolean(overload?.isOverloadExpected && i === 0);
        const defaultRest = te.restSeconds || def?.defaultRestSeconds || 120;

        return {
          id: `set_${Date.now()}_${te.exerciseId}_${i}`,
          weightKg: useOverload && overload
            ? overload.targetWeightKg
            : tplSet && tplSet.weightKg > 0
              ? tplSet.weightKg
              : prev?.weightKg || 0,
          reps: useOverload && overload
            ? overload.targetReps
            : tplSet && tplSet.reps > 0
              ? tplSet.reps
              : prev?.reps || te.targetRepsMin,
          completed: false,
          isWarmup: tplSet ? Boolean(tplSet.isWarmup) : false,
          restSeconds:
            tplSet && tplSet.restSeconds !== undefined ? tplSet.restSeconds : defaultRest,
        };
      });

      return {
        exerciseId: te.exerciseId,
        exerciseName: te.exerciseName,
        restSeconds: te.restSeconds || def?.defaultRestSeconds || 120,
        sets,
      };
    });

    setActiveDraft({
      title: tpl.name,
      templateId: tpl.id,
      startedAt: new Date().toISOString(),
      exercises: loggedExercises,
      notes: '',
    });
    setWorkoutSheetOpen(true);
  };

  const handleFinishWorkout = async (draft: ActiveWorkoutDraft, durationSeconds: number) => {
    if (!profile) {
      throw new Error('Profil nicht geladen');
    }
    const prSummary = evaluateWorkoutPRs(draft.exercises, workouts);
    const totalWorkoutsCount = workouts.length + 1;

    const totalVolumeKg = draft.exercises.reduce(
      (sum, ex) =>
        sum +
        ex.sets.reduce(
          (sSum, s) => sSum + (s.completed && s.reps > 0 ? s.weightKg * s.reps : 0),
          0,
        ),
      0,
    );

    const saved = saveLocalWorkout(profile.uid, {
      title: draft.title.trim() || 'Atlas Workout',
      templateId: draft.templateId,
      startedAt: draft.startedAt,
      finishedAt: new Date().toISOString(),
      durationSeconds,
      unitAtLog: unit,
      totalVolumeKg,
      exercises: draft.exercises,
      notes: draft.notes,
    });

    setWorkouts((prev) => [saved, ...prev]);
    if (draft.templateId) {
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === draft.templateId ? { ...t, lastUsedAt: saved.finishedAt } : t,
        ),
      );
    }

    return {
      workout: saved,
      totalWorkouts: totalWorkoutsCount,
      prCount: prSummary.prCount,
      prExerciseIds: prSummary.prExerciseIds,
    };
  };

  if (!profile || !profile.onboardingCompleted) {
    return (
      <OnboardingFlow
        theme={theme}
        onChangeTheme={handleChangeTheme}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  // Slightly compact native-iOS tab & sidebar icons
  const navItems: { id: Exclude<NavTab, 'profile'>; label: string; icon: React.ReactNode }[] = [
    {
      id: 'exercises',
      label: 'Exercises',
      icon: <Dumbbell className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
    {
      id: 'start',
      label: 'Workout',
      icon: <Plus className="w-6 h-6" strokeWidth={2.35} />,
    },
    {
      id: 'progress',
      label: 'Progress',
      icon: <TrendingUp className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
  ];

  const isMinimizedWorkoutVisible = Boolean(activeDraft && !workoutSheetOpen);
  const initials = profile.displayName.trim().slice(0, 2).toUpperCase() || 'AT';

  return (
    <div className="min-h-screen bg-[#F6F6F3] dark:bg-black text-zinc-900 dark:text-white flex flex-col lg:flex-row transition-colors">
      {/* Desktop Left Sidebar (Notion-inspired clean rail) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-black/10 dark:border-white/10 bg-[#EFECE6]/70 dark:bg-[#08080B] p-5 justify-between">
        <div className="space-y-7">
          <div className="flex items-center gap-3 px-2">
            <AtlasLogo size={34} />
            <span className="font-display text-xl font-bold tracking-tight">Atlas</span>
          </div>

          <nav className="space-y-1" aria-label="Hauptnavigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-[14px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#007AFF]/12 dark:bg-[#0A84FF]/15 text-[#007AFF] dark:text-[#0A84FF]'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => handleChangeTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-full min-h-[40px] px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-white/[0.08] transition-colors"
        >
          <span>Erscheinungsbild</span>
          <span className="flex items-center gap-1.5 text-[#007AFF] dark:text-[#0A84FF]">
            {theme === 'dark' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                Dunkel
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" />
                Hell
              </>
            )}
          </span>
        </button>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar: Frosted iOS translucent header with App Icon Left, Avatar Right (same size) */}
        <header className="sticky top-0 z-30 bg-[#F6F6F3]/85 dark:bg-black/85 backdrop-blur-xl border-b border-black/8 dark:border-white/10 pt-[env(safe-area-inset-top)]">
          <div className="px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AtlasLogo size={34} className="lg:hidden" />
              <span className="font-display text-lg font-bold tracking-tight lg:hidden">Atlas</span>
              <span className="hidden lg:inline text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {profile.displayName} · Progressive Overload Aktiv
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'profile' ? 'start' : 'profile'))}
              className={`w-[34px] h-[34px] rounded-full overflow-hidden flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                activeTab === 'profile'
                  ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
                  : 'border border-black/15 dark:border-white/20 hover:border-black/40 dark:hover:border-white/50'
              }`}
              aria-label="Profil & Maße öffnen"
              title="Profil öffnen"
            >
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="w-full h-full bg-zinc-200 dark:bg-[#1C1C21] text-[11px] font-bold text-zinc-800 dark:text-white flex items-center justify-center">
                  {initials}
                </span>
              )}
            </button>
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 ${
            isMinimizedWorkoutVisible ? 'pb-40 lg:pb-24' : 'pb-24 lg:pb-10'
          }`}
        >
          <div key={activeTab} className="animate-atlas-fade">
            {activeTab === 'start' && (
              <StartWorkoutView
                templates={templates}
                workouts={workouts}
                exercises={allExercises}
                unit={unit}
                goal={profile.fitnessGoal}
                onToggleUnit={handleToggleUnit}
                onStartEmptyWorkout={handleStartEmptyWorkout}
                onStartTemplateWorkout={handleStartTemplateWorkout}
                onCreateTemplate={async (tpl: {
                  name: string;
                  folder: string;
                  exercises: TemplateExercise[];
                }) => {
                  const created = createLocalTemplate(profile.uid, tpl);
                  setTemplates((prev) => [...prev, created]);
                }}
                onUpdateTemplate={async (templateId, tpl) => {
                  const updated = updateLocalTemplate(profile.uid, templateId, tpl);
                  if (updated) {
                    setTemplates((prev) => prev.map((t) => (t.id === templateId ? updated : t)));
                  }
                }}
                onDeleteTemplate={async (id) => {
                  deleteLocalTemplate(profile.uid, id);
                  setTemplates((prev) => prev.filter((t) => t.id !== id));
                }}
                onInspectExercise={(ex) => setInspectedExercise({ ex, tab: 'guide' })}
                onCreateCustomExercise={async (ex) => {
                  const created = createLocalCustomExercise(profile.uid, ex);
                  setCustomExercises((prev) => [...prev, created]);
                }}
              />
            )}

            {activeTab === 'exercises' && (
              <ExercisesView
                exercises={allExercises}
                workouts={workouts}
                unit={unit}
                goal={profile.fitnessGoal}
                onSelectExercise={(ex) => setInspectedExercise({ ex, tab: 'guide' })}
                onCreateCustomExercise={async (ex) => {
                  const created = createLocalCustomExercise(profile.uid, ex);
                  setCustomExercises((prev) => [...prev, created]);
                }}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressView
                exercises={allExercises}
                workouts={workouts}
                measurements={measurements}
                unit={unit}
                goal={profile.fitnessGoal}
                weeklyTargetDays={profile.weeklyTargetDays}
                theme={theme}
                onAddMeasurement={async (m) => {
                  const added = addLocalMeasurement(profile.uid, m);
                  setMeasurements((prev) => [added, ...prev]);
                }}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                profile={profile}
                measurements={measurements}
                workouts={workouts}
                exercises={allExercises}
                unit={unit}
                theme={theme}
                onChangeTheme={handleChangeTheme}
                onUpdateProfile={async (updates) => {
                  const updated = saveLocalProfile(updates, profile.uid);
                  setProfile(updated);
                }}
                onImportWorkouts={async (items) => {
                  const imported = importLocalWorkoutsBatch(profile.uid, items);
                  setWorkouts((prev) => [...imported, ...prev]);
                }}
                onSignOut={() => {
                  clearLocalSession();
                  setProfile(null);
                }}
              />
            )}
          </div>
        </main>
      </div>

      {/* Minimized Active Workout Bar */}
      {isMinimizedWorkoutVisible && activeDraft && (
        <MinimizedWorkoutBar
          draft={activeDraft}
          onExpand={() => setWorkoutSheetOpen(true)}
        />
      )}

      {/* Mobile Fixed Bottom Navigation Bar (iOS frosted translucent tab bar: Exercises, Workout, Progress) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/88 dark:bg-black/88 backdrop-blur-xl border-t border-black/10 dark:border-white/10 grid grid-cols-3 h-[70px] pb-1 px-2"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                active
                  ? 'text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-semibold tracking-tight leading-snug whitespace-nowrap px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Workout Tracking Sheet */}
      {activeDraft && workoutSheetOpen && (
        <ActiveWorkoutSheet
          draft={activeDraft}
          exercises={allExercises}
          workouts={workouts}
          unit={unit}
          goal={profile.fitnessGoal}
          onUpdateDraft={setActiveDraft}
          onFinishWorkout={handleFinishWorkout}
          onDismissSummary={() => {
            setActiveDraft(null);
            setWorkoutSheetOpen(false);
            setActiveTab('start');
          }}
          onCancelWorkout={() => {
            setActiveDraft(null);
            setWorkoutSheetOpen(false);
          }}
          onMinimize={() => setWorkoutSheetOpen(false)}
          onInspectExercise={(ex, tab) => setInspectedExercise({ ex, tab })}
          onCreateCustomExercise={async (ex) => {
            const created = createLocalCustomExercise(profile.uid, ex);
            setCustomExercises((prev) => [...prev, created]);
          }}
        />
      )}

      {/* Exercise Form Guide, Instructions & Progression Graph Modal */}
      {inspectedExercise && (
        <ExerciseDetailModal
          exercise={inspectedExercise.ex}
          workouts={workouts}
          unit={unit}
          goal={profile.fitnessGoal}
          theme={theme}
          initialTab={inspectedExercise.tab}
          onClose={() => setInspectedExercise(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AtlasApp />
    </ErrorBoundary>
  );
}
