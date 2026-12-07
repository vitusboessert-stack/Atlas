import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  BodyMeasurement,
  ExerciseDefinition,
  FitnessGoal,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { buildExerciseProgressSeries, calculateProgressiveOverload } from '../lib/overload';
import { formatWeight, toDisplayWeight } from '../lib/units';

interface ProgressViewProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  unit: WeightUnit;
  goal: FitnessGoal;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  exercises,
  workouts,
  measurements,
  unit,
  goal,
}) => {
  const loggedExerciseIds = useMemo(() => {
    const set = new Set<string>();
    for (const w of workouts) {
      for (const ex of w.exercises) {
        set.add(ex.exerciseId);
      }
    }
    return set;
  }, [workouts]);

  const selectableExercises = useMemo(() => {
    const withData = exercises.filter((e) => loggedExerciseIds.has(e.id));
    return withData.length > 0 ? withData : exercises;
  }, [exercises, loggedExerciseIds]);

  const [selectedId, setSelectedId] = useState<string>(
    selectableExercises[0]?.id || 'bench_press_barbell',
  );

  const activeExercise =
    exercises.find((e) => e.id === selectedId) || selectableExercises[0];

  const series = useMemo(
    () => (activeExercise ? buildExerciseProgressSeries(activeExercise.id, workouts) : []),
    [activeExercise, workouts],
  );

  const overload = useMemo(
    () =>
      activeExercise
        ? calculateProgressiveOverload(activeExercise.id, workouts, goal, activeExercise)
        : null,
    [activeExercise, workouts, goal],
  );

  const chartData = useMemo(
    () =>
      series.map((p) => ({
        date: p.dateLabel,
        weight: toDisplayWeight(p.maxWeightKg, unit),
        e1rm: toDisplayWeight(p.estimated1RMKg, unit),
        maxReps: p.maxReps,
        totalReps: p.totalReps,
        volume: toDisplayWeight(p.volumeKg, unit),
      })),
    [series, unit],
  );

  const bodyWeightSeries = useMemo(() => {
    return [...measurements]
      .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
      .map((m) => ({
        date: new Date(m.recordedAt).toLocaleDateString('de-DE', {
          day: '2-digit',
          month: 'short',
        }),
        weight: toDisplayWeight(m.weightKg, unit),
      }));
  }, [measurements, unit]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Progress & Graphen</h1>
          <p className="text-sm text-zinc-400">
            Individuelle Gewichts- und Wiederholungsentwicklung je Übung
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label className="block text-xs text-zinc-400 mb-1">Übung auswählen</label>
          <select
            value={activeExercise?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl bg-[#16161A] border border-white/15 px-3 text-sm font-semibold text-white focus:outline-none focus:border-[#0A84FF]"
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} {loggedExerciseIds.has(ex.id) ? '★' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overload Prediction Banner for Selected Exercise */}
      {overload?.isOverloadExpected && (
        <div className="rounded-2xl bg-[#FF3B30]/12 border border-[#FF3B30]/35 p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-[#FF3B30] text-white font-black text-lg flex items-center justify-center shrink-0">
              !
            </span>
            <div>
              <p className="text-sm font-bold text-white">
                Nächster Progressive Overload für {activeExercise?.name}
              </p>
              <p className="text-xs text-zinc-300">{overload.reason}</p>
            </div>
          </div>
          <div className="font-mono-num text-lg font-extrabold text-[#FF3B30]">
            {overload.targetWeightKg > 0
              ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
              : `${overload.targetReps} Wdh.`}
          </div>
        </div>
      )}

      {chartData.length === 0 ? (
        <div className="rounded-2xl bg-[#111114] border border-white/10 p-10 text-center space-y-2">
          <TrendingUp className="w-8 h-8 text-[#0A84FF] mx-auto" />
          <p className="text-base font-bold text-white">
            Noch keine Daten für {activeExercise?.name}
          </p>
          <p className="text-xs text-zinc-400">
            Schließe ein Workout mit dieser Übung ab, um deinen Gewichts-, 1RM- und Rep-Verlauf zu
            visualisieren.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Chart 1: Weight & Estimated 1RM */}
          <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Gewicht & Geschätztes 1RM ({unit})
              </h2>
              <p className="text-xs text-zinc-400">Maximales Satzgewicht pro Trainingseinheit</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="atlasWeightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#0A84FF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} width={40} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    name={`Max Gewicht (${unit})`}
                    stroke="#0A84FF"
                    strokeWidth={2.5}
                    fill="url(#atlasWeightGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="e1rm"
                    name={`Est. 1RM (${unit})`}
                    stroke="#30D158"
                    strokeWidth={2}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Reps Progression */}
          <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-white">Wiederholungs-Entwicklung</h2>
              <p className="text-xs text-zinc-400">
                Max Reps im Top-Satz & Gesamt-Wiederholungen pro Einheit
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} width={36} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="maxReps"
                    name="Max Reps (Top-Satz)"
                    fill="#30D158"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="totalReps"
                    name="Gesamt-Reps"
                    fill="#0A84FF"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Body Weight Chart */}
      {bodyWeightSeries.length > 0 && (
        <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-white">Körpergewicht ({unit})</h2>
            <p className="text-xs text-zinc-400">Verlauf deiner Körpermaße</p>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bodyWeightSeries}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} width={40} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111114',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  name={`Körpergewicht (${unit})`}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  fill="rgba(255,255,255,0.08)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
