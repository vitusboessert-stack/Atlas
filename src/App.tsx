import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Clock, Dumbbell, LogOut, Plus, TrendingUp, User as UserIcon } from 'lucide-react';
import { AtlasLogo } from './components/AtlasLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingFlow } from './components/OnboardingFlow';
import { StartWorkoutView } from './components/StartWorkoutView';
import { ExercisesView } from './components/ExercisesView';
import { HistoryView } from './components/HistoryView';
import { ProgressView } from './components/ProgressView';
import { ProfileView } from './components/ProfileView';
import { ActiveWorkoutSheet } from './components/ActiveWorkoutSheet';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { EXERCISE_CATALOG } from './data/exercises';
import { auth, googleProvider } from './lib/firebase';
import {
  addBodyMeasurement,
  createCustomExercise,
  createWorkoutTemplate,
  deleteWorkoutLog,
  deleteWorkoutTemplate,
  ensureExampleTemplates,
  fetchCustomExercises,
  fetchMeasurements,
  fetchTemplates,
  fetchUserProfile,
  fetchWorkouts,
  importWorkoutLogsBatch,
  saveUserProfile,
  saveWorkoutLog,
  seedStarterTemplatesIfEmpty,
  updatePreferredUnit,
} from './lib/firestoreService';
import { calculateProgressiveOverload, getPreviousSetsForExercise } from './lib/overload';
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

type NavTab = 'profile' | 'history' | 'start' | 'exercises' | 'progress';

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
      className="fixed bottom-[72px] left-0 right-0 z-30 lg:bottom-4 lg:left-64 lg:right-0 lg:mx-auto lg:max-w-md lg:rounded-2xl bg-[#111114] border-t lg:border border-white/15 px-4 pt-2 pb-2.5 flex flex-col items-center justify-center hover:bg-[#18181D] active:bg-[#1C1C21] transition-colors shadow-2xl"
      aria-label={`Aktives Workout ${draft.title} öffnen`}
    >
      <span className="w-9 h-1 rounded-full bg-zinc-600 mb-1.5" aria-hidden="true" />
      <span className="text-sm font-bold text-white leading-tight truncate max-w-full">
        {draft.title}
      </span>
      <span className="text-xs font-mono-num text-zinc-400 mt-0.5">
        {formatDuration(elapsed)}
      </span>
    </button>
  );
};

function AtlasApp() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [customExercises, setCustomExercises] = useState<CustomExercise[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('start');
  const [unit, setUnit] = useState<WeightUnit>('kg');

  // Active workout tracking state
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [workoutSheetOpen, setWorkoutSheetOpen] = useState(false);

  // Exercise video/tips/graph detail modal
  const [inspectedExercise, setInspectedExercise] = useState<{
    ex: ExerciseDefinition;
    tab: 'guide' | 'graphs';
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (!user) {
        setProfile(null);
        setMeasurements([]);
        setTemplates([]);
        setWorkouts([]);
        setCustomExercises([]);
        return;
      }

      setDataLoading(true);
      try {
        const [prof, meas, tpls, wrks, customEx] = await Promise.all([
          fetchUserProfile(user.uid),
          fetchMeasurements(user.uid),
          fetchTemplates(user.uid),
          fetchWorkouts(user.uid),
          fetchCustomExercises(user.uid),
        ]);
        setProfile(prof);
        if (prof?.preferredUnit) {
          setUnit(prof.preferredUnit);
        }
        const syncedTpls = await ensureExampleTemplates(user.uid, tpls);
        setMeasurements(meas);
        setTemplates(syncedTpls);
        setWorkouts(wrks);
        setCustomExercises(customEx);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Fehler beim Laden der Datenbank.');
      } finally {
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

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

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Anmeldung fehlgeschlagen.');
    }
  };

  const handleCompleteOnboarding = async (
    newProfile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
    initialMeasurement: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>,
  ) => {
    if (!authUser) return;
    await saveUserProfile(authUser.uid, newProfile, !profile);
    const createdMeas = await addBodyMeasurement(authUser.uid, initialMeasurement);
    const seededTemplates = await seedStarterTemplatesIfEmpty(authUser.uid);

    setProfile({ uid: authUser.uid, ...newProfile });
    setUnit(newProfile.preferredUnit);
    setMeasurements([createdMeas]);
    setTemplates(seededTemplates);
  };

  const handleToggleUnit = (nextUnit: WeightUnit) => {
    setUnit(nextUnit);
    if (authUser && profile) {
      setProfile({ ...profile, preferredUnit: nextUnit });
      void updatePreferredUnit(authUser.uid, nextUnit);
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

      const setsCount = Math.max(te.targetSets, prevSets.length || 0);
      const sets = Array.from({ length: setsCount }, (_, i) => {
        const prev = prevSets[i];
        const useOverload = Boolean(overload?.isOverloadExpected);
        return {
          id: `set_${Date.now()}_${te.exerciseId}_${i}`,
          weightKg: useOverload && overload ? overload.targetWeightKg : prev?.weightKg || 0,
          reps: useOverload && overload ? overload.targetReps : prev?.reps || te.targetRepsMin,
          completed: false,
          isWarmup: prev?.isWarmup || false,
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
    if (!authUser) return;
    const totalVolumeKg = draft.exercises.reduce(
      (sum, ex) =>
        sum +
        ex.sets.reduce(
          (sSum, s) => sSum + (s.completed && s.reps > 0 ? s.weightKg * s.reps : 0),
          0,
        ),
      0,
    );

    const saved = await saveWorkoutLog(authUser.uid, {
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
    setActiveDraft(null);
    setWorkoutSheetOpen(false);
    setActiveTab('history');
  };

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 gap-4">
        <AtlasLogo size={52} />
      </div>
    );
  }

  if (!authUser || !profile || !profile.onboardingCompleted) {
    return (
      <OnboardingFlow
        authUser={authUser}
        authLoading={authLoading}
        authError={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-6 h-6" strokeWidth={2.5} /> },
    { id: 'history', label: 'History', icon: <Clock className="w-6 h-6" strokeWidth={2.5} /> },
    { id: 'start', label: 'Workout', icon: <Plus className="w-7 h-7" strokeWidth={2.75} /> },
    { id: 'exercises', label: 'Exercises', icon: <Dumbbell className="w-6 h-6" strokeWidth={2.5} /> },
    { id: 'progress', label: 'Progress', icon: <TrendingUp className="w-6 h-6" strokeWidth={2.5} /> },
  ];

  const isMinimizedWorkoutVisible = Boolean(activeDraft && !workoutSheetOpen);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#050507] p-5 justify-between">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <AtlasLogo size={38} />
            <span className="font-display text-xl font-bold tracking-tight">Atlas</span>
          </div>

          <nav className="space-y-1.5" aria-label="Hauptnavigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3.5 text-[15px] font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0A84FF]/15 text-[#0A84FF]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-zinc-400">Einheit</span>
            <button
              type="button"
              onClick={() => handleToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
              className="min-h-[34px] px-3 rounded-lg bg-[#1C1C21] border border-white/10 text-xs font-bold hover:border-[#0A84FF]"
            >
              <span className={unit === 'kg' ? 'text-[#0A84FF]' : 'text-zinc-500'}>kg</span>
              <span className="text-zinc-600 mx-1">/</span>
              <span className={unit === 'lbs' ? 'text-[#0A84FF]' : 'text-zinc-500'}>lbs</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar with Atlas Logo + 1-Click KG/LBS Toggle */}
        <header className="sticky top-0 z-30 bg-black/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AtlasLogo size={30} className="lg:hidden" />
            <span className="font-display text-lg font-bold tracking-tight lg:hidden">Atlas</span>
            <span className="hidden lg:inline text-xs font-medium text-zinc-400">
              {profile.displayName} · Progressive Overload Aktiv
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === 'profile' ? (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="min-h-[36px] px-3.5 rounded-xl bg-[#16161A] border border-white/15 text-xs font-bold text-zinc-200 hover:text-white hover:border-white/30 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Abmelden
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
                className="min-h-[36px] px-3 rounded-xl bg-[#16161A] border border-white/15 text-xs font-bold hover:border-[#0A84FF] transition-colors whitespace-nowrap"
                title="Klicken um zwischen kg und lbs zu wechseln"
              >
                <span className={unit === 'kg' ? 'text-[#0A84FF]' : 'text-zinc-500'}>kg</span>
                <span className="text-zinc-600 mx-1">/</span>
                <span className={unit === 'lbs' ? 'text-[#0A84FF]' : 'text-zinc-500'}>lbs</span>
              </button>
            )}
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 ${
            isMinimizedWorkoutVisible ? 'pb-40 lg:pb-24' : 'pb-24 lg:pb-10'
          }`}
        >
          {activeTab === 'start' && (
            <StartWorkoutView
              templates={templates}
              workouts={workouts}
              exercises={allExercises}
              unit={unit}
              goal={profile.fitnessGoal}
              onStartEmptyWorkout={handleStartEmptyWorkout}
              onStartTemplateWorkout={handleStartTemplateWorkout}
              onCreateTemplate={async (tpl: {
                name: string;
                folder: string;
                exercises: TemplateExercise[];
              }) => {
                const created = await createWorkoutTemplate(authUser.uid, tpl);
                setTemplates((prev) => [...prev, created]);
              }}
              onDeleteTemplate={async (id) => {
                await deleteWorkoutTemplate(authUser.uid, id);
                setTemplates((prev) => prev.filter((t) => t.id !== id));
              }}
              onInspectExercise={(ex) => setInspectedExercise({ ex, tab: 'guide' })}
              onCreateCustomExercise={async (ex) => {
                const created = await createCustomExercise(authUser.uid, ex);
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
                const created = await createCustomExercise(authUser.uid, ex);
                setCustomExercises((prev) => [...prev, created]);
              }}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              workouts={workouts}
              measurements={measurements}
              profile={profile}
              exercises={allExercises}
              unit={unit}
              onDeleteWorkout={async (id) => {
                await deleteWorkoutLog(authUser.uid, id);
                setWorkouts((prev) => prev.filter((w) => w.id !== id));
              }}
              onImportWorkouts={async (items) => {
                const imported = await importWorkoutLogsBatch(authUser.uid, items);
                setWorkouts((prev) => [...imported, ...prev]);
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
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              measurements={measurements}
              workouts={workouts}
              unit={unit}
              onUpdateProfile={async (updates) => {
                await saveUserProfile(authUser.uid, updates, false);
                setProfile({ uid: authUser.uid, ...updates });
              }}
              onAddMeasurement={async (m) => {
                const added = await addBodyMeasurement(authUser.uid, m);
                setMeasurements((prev) => [added, ...prev]);
              }}
            />
          )}
        </main>
      </div>

      {/* Minimized Active Workout Bar matching Screenshot 1 */}
      {isMinimizedWorkoutVisible && activeDraft && (
        <MinimizedWorkoutBar
          draft={activeDraft}
          onExpand={() => setWorkoutSheetOpen(true)}
        />
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-black/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 h-[76px] pb-1 px-1"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#0A84FF]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-bold tracking-tight leading-snug whitespace-nowrap px-0.5">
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
          onToggleUnit={handleToggleUnit}
          onUpdateDraft={setActiveDraft}
          onFinishWorkout={handleFinishWorkout}
          onCancelWorkout={() => {
            setActiveDraft(null);
            setWorkoutSheetOpen(false);
          }}
          onMinimize={() => setWorkoutSheetOpen(false)}
          onInspectExercise={(ex, tab) => setInspectedExercise({ ex, tab })}
          onCreateCustomExercise={async (ex) => {
            const created = await createCustomExercise(authUser.uid, ex);
            setCustomExercises((prev) => [...prev, created]);
          }}
        />
      )}

      {/* Exercise Form Video, Extra Tips & Progression Graph Modal */}
      {inspectedExercise && (
        <ExerciseDetailModal
          exercise={inspectedExercise.ex}
          workouts={workouts}
          unit={unit}
          goal={profile.fitnessGoal}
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
