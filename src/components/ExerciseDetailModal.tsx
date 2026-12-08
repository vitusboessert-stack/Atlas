import React, { useMemo, useState } from 'react';
import { History, PlayCircle, TrendingUp, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Exercise3DPlayer } from './Exercise3DPlayer';
import type { ExerciseDefinition, FitnessGoal, WeightUnit, WorkoutLog } from '../types/atlas';
import type { AtlasTheme } from '../lib/localStore';
import { buildExerciseProgressSeries, calculateProgressiveOverload } from '../lib/overload';
import { formatWeight, toDisplayWeight } from '../lib/units';

interface ExerciseDetailModalProps {
  exercise: ExerciseDefinition;
  workouts: WorkoutLog[];
  unit: WeightUnit;
  goal: FitnessGoal;
  theme: AtlasTheme;
  initialTab?: 'guide' | 'graphs' | 'history';
  onClose: () => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  workouts,
  unit,
  goal,
  theme,
  initialTab = 'guide',
  onClose,
}) => {
  const [tab, setTab] = useState<'guide' | 'graphs' | 'history'>(initialTab);
  const [chartMetric, setChartMetric] = useState<'weight' | 'reps' | 'e1rm'>('weight');

  const isDark = theme === 'dark';

  const overload = useMemo(
    () => calculateProgressiveOverload(exercise.id, workouts, goal, exercise),
    [exercise, workouts, goal],
  );

  const series = useMemo(
    () => buildExerciseProgressSeries(exercise.id, workouts),
    [exercise.id, workouts],
  );

  const chartData = useMemo(
    () =>
      series.map((p) => ({
        date: p.dateLabel,
        weight: toDisplayWeight(p.maxWeightKg, unit),
        reps: p.maxReps,
        totalReps: p.totalReps,
        e1rm: toDisplayWeight(p.estimated1RMKg, unit),
      })),
    [series, unit],
  );

  const historySessions = useMemo(() => {
    return [...workouts]
      .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime())
      .map((w) => ({
        workout: w,
        ex: w.exercises.find((e) => e.exerciseId === exercise.id),
      }))
      .filter((item) => item.ex && item.ex.sets.length > 0);
  }, [workouts, exercise.id]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={exercise.name}
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-white/15 flex flex-col overflow-hidden shadow-2xl animate-atlas-sheet">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-white/10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white truncate">
                {exercise.name}
              </h2>
              {overload?.isOverloadExpected && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-black text-[#FF3B30]"
                  title={overload.reason}
                >
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#FF3B30] text-white text-xs font-black">
                    !
                  </span>
                  {overload.targetWeightKg > 0
                    ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
                    : `${overload.targetReps} Wdh.`}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {exercise.bodyPart} · {exercise.category} · {exercise.primaryMuscle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-full bg-zinc-100 dark:bg-[#1C1C21] text-zinc-500 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center shrink-0 transition-colors"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Native iOS Segmented Control */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#1C1C21]">
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                tab === 'guide'
                  ? 'bg-white dark:bg-[#0A84FF] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              3D Guide
            </button>
            <button
              type="button"
              onClick={() => setTab('graphs')}
              className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                tab === 'graphs'
                  ? 'bg-white dark:bg-[#0A84FF] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Graphen
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                tab === 'history'
                  ? 'bg-white dark:bg-[#0A84FF] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Verlauf ({historySessions.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {overload?.isOverloadExpected && (
            <div className="rounded-2xl bg-[#FF3B30]/10 dark:bg-[#FF3B30]/12 border border-[#FF3B30]/35 p-4 flex items-start gap-3">
              <span className="w-7 h-7 rounded-lg bg-[#FF3B30] text-white font-black text-base flex items-center justify-center shrink-0">
                !
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  Progressive Overload Ziel:{' '}
                  <span className="text-[#FF3B30] font-mono-num">
                    {overload.targetWeightKg > 0
                      ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
                      : `${overload.targetReps} Wdh.`}
                  </span>
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300">{overload.reason}</p>
              </div>
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-6">
              <Exercise3DPlayer
                exerciseId={exercise.id}
                exerciseName={exercise.name}
                motionType={exercise.motionType}
              />

              <div className="space-y-3 px-1">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Instructions</h3>
                <ol className="space-y-3.5">
                  {exercise.tips.map((tip, i) => (
                    <li
                      key={i}
                      className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-200 flex items-start gap-3"
                    >
                      <span className="font-semibold text-zinc-400 shrink-0 w-5">{i + 1}.</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {exercise.mistakes.length > 0 && (
                <div className="space-y-3 px-1 pt-3 border-t border-zinc-200/80 dark:border-white/10">
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Häufige Fehler
                  </h3>
                  <ol className="space-y-2.5">
                    {exercise.mistakes.map((m, i) => (
                      <li
                        key={i}
                        className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 flex items-start gap-3"
                      >
                        <span className="font-semibold text-[#FF3B30] shrink-0 w-5">{i + 1}.</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {tab === 'graphs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#1C1C21]">
                  {(
                    [
                      { id: 'weight', label: `Gewicht (${unit})` },
                      { id: 'reps', label: 'Max Reps' },
                      { id: 'e1rm', label: `Est. 1RM (${unit})` },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMetric(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        chartMetric === m.id
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {chartData.length === 0 ? (
                <div className="rounded-2xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200/70 dark:border-white/5 p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Noch keine Trainingsdaten
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Protokolliere diese Übung mindestens einmal, um hier deine Gewichts- und
                    Rep-Kurve zu sehen.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200/70 dark:border-white/5 p-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="atlasExGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#0A84FF" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'}
                        vertical={false}
                      />
                      <XAxis dataKey="date" stroke={isDark ? '#71717A' : '#6B7280'} fontSize={11} />
                      <YAxis
                        stroke={isDark ? '#71717A' : '#6B7280'}
                        fontSize={11}
                        width={42}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#111114' : '#FFFFFF',
                          border: isDark
                            ? '1px solid rgba(255,255,255,0.12)'
                            : '1px solid rgba(15,23,42,0.1)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: isDark ? '#FFFFFF' : '#111827',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={chartMetric}
                        name={
                          chartMetric === 'weight'
                            ? `Max Gewicht (${unit})`
                            : chartMetric === 'reps'
                              ? 'Max Reps'
                              : `Est. 1RM (${unit})`
                        }
                        stroke="#0A84FF"
                        strokeWidth={2.5}
                        fill="url(#atlasExGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {historySessions.length === 0 ? (
                <div className="rounded-2xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200/70 dark:border-white/5 p-8 text-center">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Noch keine absolvierten Sätze für {exercise.name}.
                  </p>
                </div>
              ) : (
                historySessions.map(({ workout, ex }) => (
                  <div
                    key={workout.id}
                    className="rounded-2xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200/70 dark:border-white/5 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        {workout.title}
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {new Date(workout.finishedAt).toLocaleDateString('de-DE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {ex?.sets.map((s, idx) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between text-xs font-mono-num text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="text-zinc-500">Satz {idx + 1}</span>
                          <span>
                            {formatWeight(s.weightKg, unit)} × {s.reps}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
