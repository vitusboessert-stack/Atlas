import React, { useMemo, useState } from 'react';
import { Target, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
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
import type { AtlasTheme } from '../lib/localStore';
import { buildExerciseProgressSeries, calculateProgressiveOverload } from '../lib/overload';
import { formatWeight, fromDisplayWeight, toDisplayWeight } from '../lib/units';

interface ProgressViewProps {
  exercises: ExerciseDefinition[];
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  unit: WeightUnit;
  goal: FitnessGoal;
  weeklyTargetDays: number;
  theme: AtlasTheme;
  onAddMeasurement: (m: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
}

function getMondayOfWeek(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  exercises,
  workouts,
  measurements,
  unit,
  goal,
  weeklyTargetDays,
  theme,
  onAddMeasurement,
}) => {
  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const axisTickColor = isDark ? '#8E8E93' : '#6B7280';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111114' : '#FFFFFF',
    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.1)',
    borderRadius: '12px',
    fontSize: '12px',
    color: isDark ? '#FFFFFF' : '#111827',
  };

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
  const [showTargetLine, setShowTargetLine] = useState(true);

  const latestMeas = measurements[0];
  const [showAddMeas, setShowAddMeas] = useState(false);
  const [weightInput, setWeightInput] = useState(
    latestMeas?.weightKg ? String(toDisplayWeight(latestMeas.weightKg, unit)) : '80',
  );
  const [savingMeas, setSavingMeas] = useState(false);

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

  // Workouts Per Week (Last 8 Weeks)
  const weeklyWorkoutsData = useMemo(() => {
    const currentMonday = getMondayOfWeek(new Date());
    const weeks: { label: string; count: number; isCurrent: boolean }[] = [];

    for (let i = 7; i >= 0; i--) {
      const start = new Date(currentMonday);
      start.setDate(currentMonday.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 7);

      const count = workouts.filter((w) => {
        const dt = new Date(w.finishedAt);
        return dt >= start && dt < end;
      }).length;

      weeks.push({
        label: `${start.getDate()}.${start.getMonth() + 1}.`,
        count,
        isCurrent: i === 0,
      });
    }
    return weeks;
  }, [workouts]);

  const maxWeeklyCount = useMemo(() => {
    const dataMax = Math.max(0, ...weeklyWorkoutsData.map((w) => w.count));
    return Math.max(3, weeklyTargetDays || 3, dataMax);
  }, [weeklyWorkoutsData, weeklyTargetDays]);

  const sortedMeasurementsDesc = useMemo(
    () =>
      [...measurements].sort(
        (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      ),
    [measurements],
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

  const handleOpenAddMeasurement = () => {
    setWeightInput(latestMeas?.weightKg ? String(toDisplayWeight(latestMeas.weightKg, unit)) : '80');
    setShowAddMeas((v) => !v);
  };

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!Number.isFinite(num) || num <= 0) return;
    setSavingMeas(true);
    try {
      await onAddMeasurement({
        recordedAt: new Date().toISOString(),
        heightCm: latestMeas?.heightCm || 180,
        weightKg: fromDisplayWeight(num, unit),
      });
      setShowAddMeas(false);
    } finally {
      setSavingMeas(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 animate-atlas-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Progress
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Aktivität, Übungsentwicklung & Körpergewicht
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Übung auswählen
          </label>
          <select
            value={activeExercise?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#16161A] border border-zinc-200 dark:border-white/15 px-3 text-sm font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} {loggedExerciseIds.has(ex.id) ? '★' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overload Prediction Banner */}
      {overload?.isOverloadExpected && (
        <div className="rounded-2xl bg-[#FF3B30]/10 dark:bg-[#FF3B30]/12 border border-[#FF3B30]/35 p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-[#FF3B30] text-white font-black text-lg flex items-center justify-center shrink-0">
              !
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                Nächster Progressive Overload für {activeExercise?.name}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">{overload.reason}</p>
            </div>
          </div>
          <div className="font-mono-num text-lg font-extrabold text-[#FF3B30]">
            {overload.targetWeightKg > 0
              ? `${formatWeight(overload.targetWeightKg, unit)} × ${overload.targetReps}`
              : `${overload.targetReps} Wdh.`}
          </div>
        </div>
      )}

      {/* Exercise Charts */}
      {chartData.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-8 text-center space-y-2 shadow-xs dark:shadow-none">
          <TrendingUp className="w-7 h-7 text-[#007AFF] dark:text-[#0A84FF] mx-auto" />
          <p className="text-base font-bold text-zinc-900 dark:text-white">
            Noch keine Daten für {activeExercise?.name}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Schließe ein Workout mit dieser Übung ab, um deinen Gewichts-, 1RM- und Rep-Verlauf zu
            sehen.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Chart 1: Weight & Estimated 1RM */}
          <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-3 shadow-xs dark:shadow-none">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Gewicht & Geschätztes 1RM ({unit})
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Maximales Satzgewicht pro Trainingseinheit
              </p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="atlasWeightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0A84FF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" stroke={axisTickColor} fontSize={11} />
                  <YAxis stroke={axisTickColor} fontSize={11} width={40} />
                  <Tooltip contentStyle={tooltipStyle} />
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
          <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-3 shadow-xs dark:shadow-none">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Wiederholungs-Entwicklung
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Max Reps im Top-Satz & Gesamt-Wiederholungen pro Einheit
              </p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" stroke={axisTickColor} fontSize={11} />
                  <YAxis stroke={axisTickColor} fontSize={11} width={36} />
                  <Tooltip contentStyle={tooltipStyle} />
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

      {/* Workouts Per Week Card (matching Attachment 1 in App Blue #0A84FF) */}
      <section className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-4 shadow-xs dark:shadow-none">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Workouts Per Week</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Activity</p>
          </div>
          <button
            type="button"
            onClick={() => setShowTargetLine((v) => !v)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              showTargetLine
                ? 'bg-[#007AFF]/15 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF]'
                : 'bg-zinc-100 dark:bg-[#1C1C21] text-zinc-400'
            }`}
            aria-label="Wochenziel-Linie ein-/ausblenden"
            title={`Wochenziel: ${weeklyTargetDays} Workouts`}
          >
            <Target className="w-4 h-4" />
          </button>
        </div>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyWorkoutsData} barCategoryGap="24%">
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                stroke={axisTickColor}
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: gridStroke }}
              />
              <YAxis
                orientation="right"
                stroke={axisTickColor}
                fontSize={11}
                width={26}
                allowDecimals={false}
                domain={[0, maxWeeklyCount]}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                contentStyle={tooltipStyle}
              />
              {showTargetLine && (
                <ReferenceLine
                  y={weeklyTargetDays}
                  stroke="#0A84FF"
                  strokeWidth={1.5}
                />
              )}
              <Bar dataKey="count" name="Workouts" radius={[6, 6, 0, 0]} maxBarSize={26}>
                {weeklyWorkoutsData.map((entry, idx) => (
                  <Cell
                    key={`week_${idx}`}
                    fill="#0A84FF"
                    fillOpacity={entry.isCurrent || entry.count >= weeklyTargetDays ? 1 : 0.48}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Body Weight Section: Weight Graph (#0A84FF) -> Add Measurement Button (#0A84FF) -> HISTORY */}
      <section className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/10 p-5 space-y-4 shadow-xs dark:shadow-none">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Weight</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Absolute ({unit})</p>
        </div>

        <div className="h-52 rounded-xl bg-[#F6F6F3] dark:bg-[#16161A] border border-zinc-200/70 dark:border-white/5 p-3">
          {bodyWeightSeries.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
              Noch kein Gewicht eingetragen
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bodyWeightSeries}>
                <CartesianGrid stroke={gridStroke} />
                <XAxis dataKey="date" stroke={axisTickColor} fontSize={11} />
                <YAxis
                  orientation="right"
                  stroke={axisTickColor}
                  fontSize={11}
                  width={46}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => `${v} ${unit}`}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="weight"
                  name={`Weight (${unit})`}
                  stroke="#0A84FF"
                  strokeWidth={2.5}
                  dot={{ r: 4.5, fill: '#0A84FF', stroke: '#0A84FF', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#0A84FF', stroke: '#ffffff', strokeWidth: 2 }}
                  fill="rgba(10,132,255,0.14)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenAddMeasurement}
          className="w-full min-h-[48px] rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] hover:opacity-92 active:scale-[0.99] text-white font-semibold text-base transition-all shadow-sm shadow-[#007AFF]/20"
        >
          Add Measurement
        </button>

        {showAddMeas && (
          <form
            onSubmit={handleSaveWeight}
            className="rounded-xl bg-[#F6F6F3] dark:bg-[#18181D] border border-zinc-200 dark:border-white/10 p-4 flex flex-col sm:flex-row items-stretch sm:items-end gap-3 animate-atlas-pop"
          >
            <div className="flex-1">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                Aktuelles Gewicht ({unit})
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                autoFocus
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-white/15 px-3.5 text-base font-mono-num font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddMeas(false)}
                className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-white/10 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={savingMeas}
                className="min-h-[44px] px-5 rounded-xl bg-[#30D158] text-black text-xs font-bold disabled:opacity-50"
              >
                {savingMeas ? 'Speichern…' : 'Speichern'}
              </button>
            </div>
          </form>
        )}

        {/* HISTORY Entries */}
        <div className="pt-2 space-y-3">
          <p className="text-xs font-semibold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
            History
          </p>
          {sortedMeasurementsDesc.length === 0 ? (
            <p className="text-xs text-zinc-500">Keine Gewichtseinträge vorhanden.</p>
          ) : (
            <div className="divide-y divide-zinc-200/70 dark:divide-white/5">
              {sortedMeasurementsDesc.map((m) => {
                const dt = new Date(m.recordedAt);
                const dateLabel = dt.toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const timeLabel = dt.toLocaleTimeString('de-DE', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      {dateLabel} · {timeLabel}
                    </span>
                    <span className="font-mono-num font-bold text-zinc-600 dark:text-zinc-300">
                      {formatWeight(m.weightKg, unit)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
