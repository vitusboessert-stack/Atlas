import React, { useState } from 'react';
import { getExerciseVisualSpec } from '../lib/visualization';

interface ExerciseThumbnailProps {
  exerciseId: string;
  exerciseName: string;
  bodyPart: string;
}

/**
 * Exercise thumbnail component using the Atlas photorealistic 3D studio renders
 * or a crisp neutral studio monogram with emerald green muscle indicator.
 */
export const ExerciseThumbnail: React.FC<ExerciseThumbnailProps> = ({
  exerciseId,
  exerciseName,
  bodyPart,
}) => {
  const spec = getExerciseVisualSpec(exerciseId);
  const [failed, setFailed] = useState(false);

  const showImage = Boolean(spec.thumbnailUrl && !failed);

  return (
    <div className="w-12 h-12 rounded-xl bg-[#ECEEF2] border border-black/10 dark:border-white/15 flex flex-col items-center justify-center shrink-0 overflow-hidden shadow-xs relative">
      {showImage && spec.thumbnailUrl ? (
        <img
          src={spec.thumbnailUrl}
          alt={exerciseName}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-b from-[#F4F5F8] to-[#E4E7ED] px-1">
          <span className="w-4 h-1 rounded-full bg-[#30D158]" aria-hidden="true" />
          <span className="text-[9px] font-bold tracking-wider text-zinc-700 uppercase leading-none">
            {bodyPart.slice(0, 5)}
          </span>
        </div>
      )}
    </div>
  );
};
