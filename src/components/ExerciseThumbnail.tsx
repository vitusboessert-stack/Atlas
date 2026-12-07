import React, { useState } from 'react';
import { getExerciseVisualSpec } from '../lib/visualization';

interface ExerciseThumbnailProps {
  exerciseId: string;
  exerciseName: string;
  bodyPart: string;
}

/**
 * Static exercise thumbnail component for the Exercise Library & Workout Picker.
 * Renders the pre-rendered RepDB WebP still directly with zero runtime 3D loops
 * and zero stickman SVGs.
 */
export const ExerciseThumbnail: React.FC<ExerciseThumbnailProps> = ({
  exerciseId,
  exerciseName,
  bodyPart,
}) => {
  const spec = getExerciseVisualSpec(exerciseId);
  const [failed, setFailed] = useState(false);

  return (
    <div className="w-12 h-12 rounded-xl bg-[#ECEEF2] border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
      {!failed ? (
        <img
          src={spec.thumbnailWebpUrl}
          alt={exerciseName}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-[9px] font-bold tracking-wider text-zinc-700 uppercase">
          {bodyPart.slice(0, 5)}
        </span>
      )}
    </div>
  );
};
