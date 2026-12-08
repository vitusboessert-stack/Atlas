import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { ExerciseMotionType } from '../types/atlas';
import {
  getExerciseVisualSpec,
  getMuscleDiagramsForSpec,
  MUSCLE_LABELS,
} from '../lib/visualization';

interface Exercise3DPlayerProps {
  exerciseId: string;
  exerciseName: string;
  motionType: ExerciseMotionType;
}

export const Exercise3DPlayer: React.FC<Exercise3DPlayerProps> = ({
  exerciseId,
  exerciseName,
}) => {
  const spec = useMemo(() => getExerciseVisualSpec(exerciseId), [exerciseId]);
  const muscleBreakdown = useMemo(() => getMuscleDiagramsForSpec(spec), [spec]);

  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState<'start' | 'peak'>('start');
  const stageRef = useRef<HTMLDivElement | null>(null);

  const hasAnimatedFrames = Boolean(spec.studioFrames?.animated);

  useEffect(() => {
    setPhase('start');
  }, [exerciseId]);

  useEffect(() => {
    if (!hasAnimatedFrames || !playing) return;
    let isVisible = true;
    const el = stageRef.current;

    const observer = el
      ? new IntersectionObserver(
          (entries) => {
            isVisible = entries.some((e) => e.isIntersecting);
          },
          { threshold: 0.05 },
        )
      : null;
    if (el && observer) observer.observe(el);

    const timer = window.setInterval(() => {
      if (!isVisible || document.visibilityState === 'hidden') return;
      setPhase((prev) => (prev === 'start' ? 'peak' : 'start'));
    }, 1150);

    return () => {
      clearInterval(timer);
      observer?.disconnect();
    };
  }, [hasAnimatedFrames, playing]);

  return (
    <div className="space-y-3">
      {/* Atlas Photorealistic 3D Studio Stage (#ECEEF2) */}
      <div
        ref={stageRef}
        className="relative w-full h-[290px] sm:h-[340px] rounded-2xl flex items-center justify-center bg-[#ECEEF2] border border-zinc-200/80 dark:border-white/10 overflow-hidden shadow-xs dark:shadow-none"
      >
        {spec.studioFrames ? (
          <>
            {spec.studioFrames.animated ? (
              <>
                <img
                  src={spec.studioFrames.start}
                  alt={`${exerciseName} – Ausgangsposition`}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                    phase === 'start' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <img
                  src={spec.studioFrames.peak}
                  alt={`${exerciseName} – Endposition`}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                    phase === 'peak' ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Minimal Play / Pause Toggle */}
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="absolute bottom-3 right-3 w-10 h-9 rounded-xl bg-[#007AFF]/15 dark:bg-[#0A84FF]/20 hover:bg-[#007AFF]/25 dark:hover:bg-[#0A84FF]/30 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center transition-colors backdrop-blur-xs"
                  aria-label={playing ? 'Animation pausieren' : 'Animation abspielen'}
                >
                  {playing ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                </button>
              </>
            ) : (
              <img
                src={spec.studioFrames.peak}
                alt={`${exerciseName} – Studio-Visualisierung`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            )}
          </>
        ) : (
          /* Clean Studio Anatomy Blueprint Card for exercises queued for 3D rendering */
          <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-b from-[#F2F3F6] via-[#ECEEF2] to-[#E2E5EB] text-zinc-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Atlas Studio · Anatomie
              </span>
              <span className="w-5 h-1.5 rounded-sm bg-[#30D158]" aria-hidden="true" />
            </div>

            <div className="space-y-3 my-auto">
              <h3 className="font-display text-2xl font-bold text-zinc-900 tracking-tight leading-tight">
                {exerciseName}
              </h3>

              <div className="space-y-2 pt-1">
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 w-2.5 h-2.5 rounded-sm bg-[#30D158] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Primäre Zielmuskulatur
                    </p>
                    <p className="text-sm font-bold text-zinc-900">
                      {spec.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(' · ')}
                    </p>
                  </div>
                </div>

                {spec.secondaryMuscles.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 w-2.5 h-2.5 rounded-sm bg-[#30D158]/50 shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Unterstützende Muskulatur
                      </p>
                      <p className="text-sm font-semibold text-zinc-700">
                        {spec.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(' · ')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-zinc-300/70 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-[#30D158]" />
            </div>
          </div>
        )}
      </div>

      {/* Target Muscle Legend (#30D158 Emerald Green) */}
      <div className="flex items-center flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#30D158] inline-block" />
          <span className="text-zinc-900 dark:text-zinc-200 font-medium">
            Zielmuskulatur: {spec.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
          </span>
        </span>
        {spec.secondaryMuscles.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#30D158]/55 inline-block" />
            <span>
              Unterstützend: {spec.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </span>
          </span>
        )}
      </div>

      {/* Clean Anatomical Muscle Breakdown Cards (zero GitHub cartoon drawings) */}
      {muscleBreakdown.length > 0 && (
        <div className="pt-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {muscleBreakdown.map((m) => (
              <div
                key={m.key}
                className={`rounded-xl px-3 py-2.5 bg-zinc-50 dark:bg-[#18181D] border flex items-center gap-2.5 ${
                  m.role === 'primary'
                    ? 'border-[#30D158]/55'
                    : 'border-zinc-200/80 dark:border-white/10'
                }`}
              >
                <span
                  className={`w-2 h-8 rounded-full shrink-0 ${
                    m.role === 'primary' ? 'bg-[#30D158]' : 'bg-[#30D158]/40'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span
                    className={`block text-[9px] font-bold uppercase tracking-wider ${
                      m.role === 'primary'
                        ? 'text-[#16A34A] dark:text-[#30D158]'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {m.role === 'primary' ? 'Primär' : 'Sekundär'}
                  </span>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white leading-tight truncate">
                    {m.label}
                  </p>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                    {m.anatomicalName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
