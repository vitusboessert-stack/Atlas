export type MuscleGroupKey =
  | 'upperChest'
  | 'midChest'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'traps'
  | 'lats'
  | 'rhomboids'
  | 'lowerBack'
  | 'abs'
  | 'obliques'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export const MUSCLE_LABELS: Record<MuscleGroupKey, string> = {
  upperChest: 'Obere Brust',
  midChest: 'Mittlere/Untere Brust',
  frontDelts: 'Vordere Schulter',
  sideDelts: 'Seitliche Schulter',
  rearDelts: 'Hintere Schulter',
  traps: 'Trapez',
  lats: 'Latissimus',
  rhomboids: 'Rhomboiden',
  lowerBack: 'Rückenstrecker',
  abs: 'Bauch (Rectus)',
  obliques: 'Schräge Bauchmuskeln',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearms: 'Unterarme',
  glutes: 'Gluteus',
  quads: 'Quadrizeps',
  hamstrings: 'Beinbeuger',
  calves: 'Waden',
};

const MUSCLE_DIAGRAM_FILE: Record<MuscleGroupKey, string> = {
  upperChest: 'pectoralis-major.webp',
  midChest: 'pectoralis-major.webp',
  frontDelts: 'anterior-deltoid.webp',
  sideDelts: 'lateral-deltoid.webp',
  rearDelts: 'posterior-deltoid.webp',
  traps: 'trapezius.webp',
  lats: 'latissimus-dorsi.webp',
  rhomboids: 'rhomboids.webp',
  lowerBack: 'erector-spinae.webp',
  abs: 'rectus-abdominis.webp',
  obliques: 'obliques.webp',
  biceps: 'biceps-brachii.webp',
  triceps: 'triceps-brachii.webp',
  forearms: 'forearm-flexors.webp',
  glutes: 'gluteus-maximus.webp',
  quads: 'quadriceps.webp',
  hamstrings: 'hamstrings.webp',
  calves: 'gastrocnemius.webp',
};

export interface ExerciseVisualAssetSpec {
  exerciseId: string;
  repdbSlug: string;
  isProofOfConcept: boolean;
  thumbnailWebpUrl: string;
  repdbStartUrl: string;
  repdbPeakUrl: string;
  muscleDiagramUrl: string;
  exerciseGlbUrl: string;
  sharedRigGlbUrl: string;
  animationClipName: string;
  videoMp4Url: string;
  primaryMuscles: MuscleGroupKey[];
  secondaryMuscles: MuscleGroupKey[];
  cameraPreset: 'iso' | 'side' | 'front' | 'back';
}

export const POC_EXERCISE_IDS = new Set([
  'bench_press_barbell',
  'back_extension',
  'arnold_press_dumbbell',
]);

const EXERCISE_CONFIG: Record<
  string,
  {
    repdbSlug: string;
    primary: MuscleGroupKey[];
    secondary: MuscleGroupKey[];
    cam: 'iso' | 'side' | 'front' | 'back';
  }
> = {
  ab_wheel: {
    repdbSlug: 'ab-wheel-rollout',
    primary: ['abs'],
    secondary: ['lats', 'frontDelts'],
    cam: 'side',
  },
  arnold_press_dumbbell: {
    repdbSlug: 'arnold-press',
    primary: ['frontDelts', 'sideDelts'],
    secondary: ['triceps', 'traps'],
    cam: 'iso',
  },
  back_extension: {
    repdbSlug: 'back-extension',
    primary: ['lowerBack', 'glutes'],
    secondary: ['hamstrings'],
    cam: 'iso',
  },
  bench_press_barbell: {
    repdbSlug: 'bench-press',
    primary: ['midChest', 'upperChest'],
    secondary: ['frontDelts', 'triceps'],
    cam: 'iso',
  },
  bent_over_row_dumbbell: {
    repdbSlug: 'single-arm-db-row',
    primary: ['lats', 'rhomboids'],
    secondary: ['rearDelts', 'biceps'],
    cam: 'iso',
  },
  bicep_curl_dumbbell: {
    repdbSlug: 'bicep-curl',
    primary: ['biceps'],
    secondary: ['forearms'],
    cam: 'iso',
  },
  bulgarian_split_squat: {
    repdbSlug: 'bulgarian-split-squat',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings'],
    cam: 'side',
  },
  cable_fly: {
    repdbSlug: 'cable-fly',
    primary: ['midChest'],
    secondary: ['frontDelts'],
    cam: 'iso',
  },
  deadlift_barbell: {
    repdbSlug: 'deadlift',
    primary: ['glutes', 'hamstrings'],
    secondary: ['lowerBack', 'traps', 'forearms'],
    cam: 'iso',
  },
  dip_bodyweight: {
    repdbSlug: 'dips',
    primary: ['midChest', 'triceps'],
    secondary: ['frontDelts'],
    cam: 'iso',
  },
  face_pull_cable: {
    repdbSlug: 'face-pull',
    primary: ['rearDelts'],
    secondary: ['traps', 'rhomboids'],
    cam: 'iso',
  },
  flat_leg_raise: {
    repdbSlug: 'lying-leg-raise',
    primary: ['abs'],
    secondary: ['obliques'],
    cam: 'side',
  },
  hammer_curl_dumbbell: {
    repdbSlug: 'hammer-curl',
    primary: ['biceps', 'forearms'],
    secondary: [],
    cam: 'iso',
  },
  hip_thrust_barbell: {
    repdbSlug: 'hip-thrust',
    primary: ['glutes'],
    secondary: ['hamstrings'],
    cam: 'side',
  },
  incline_chest_press_machine: {
    repdbSlug: 'chest-press-machine',
    primary: ['upperChest'],
    secondary: ['frontDelts', 'triceps'],
    cam: 'iso',
  },
  incline_dumbbell_press: {
    repdbSlug: 'incline-db-press',
    primary: ['upperChest'],
    secondary: ['frontDelts', 'triceps'],
    cam: 'iso',
  },
  lat_pulldown_cable: {
    repdbSlug: 'lat-pulldown',
    primary: ['lats'],
    secondary: ['biceps', 'rhomboids'],
    cam: 'back',
  },
  leg_curl_machine: {
    repdbSlug: 'seated-leg-curl',
    primary: ['hamstrings'],
    secondary: ['calves'],
    cam: 'side',
  },
  leg_extension_machine: {
    repdbSlug: 'leg-extension',
    primary: ['quads'],
    secondary: [],
    cam: 'side',
  },
  leg_press_machine: {
    repdbSlug: 'leg-press',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings'],
    cam: 'side',
  },
  overhead_press_barbell: {
    repdbSlug: 'seated-barbell-overhead-press',
    primary: ['frontDelts', 'sideDelts'],
    secondary: ['triceps', 'traps'],
    cam: 'iso',
  },
  pull_up: {
    repdbSlug: 'pull-up',
    primary: ['lats'],
    secondary: ['biceps', 'rhomboids'],
    cam: 'back',
  },
  romanian_deadlift_barbell: {
    repdbSlug: 'romanian-deadlift',
    primary: ['hamstrings', 'glutes'],
    secondary: ['lowerBack', 'forearms'],
    cam: 'side',
  },
  seated_lateral_raises: {
    repdbSlug: 'seated-dumbbell-lateral-raise',
    primary: ['sideDelts'],
    secondary: ['traps'],
    cam: 'front',
  },
  seated_row_machine: {
    repdbSlug: 'chest-supported-machine-row',
    primary: ['lats', 'rhomboids'],
    secondary: ['rearDelts', 'biceps'],
    cam: 'iso',
  },
  squat_barbell: {
    repdbSlug: 'squat',
    primary: ['quads', 'glutes'],
    secondary: ['lowerBack', 'abs'],
    cam: 'iso',
  },
  standing_calf_raise_dumbbell: {
    repdbSlug: 'dumbbell-calf-raise',
    primary: ['calves'],
    secondary: [],
    cam: 'side',
  },
  strict_military_press_barbell: {
    repdbSlug: 'push-press',
    primary: ['frontDelts'],
    secondary: ['sideDelts', 'triceps'],
    cam: 'iso',
  },
  triceps_extension_cable: {
    repdbSlug: 'tricep-pushdown',
    primary: ['triceps'],
    secondary: ['forearms'],
    cam: 'side',
  },
};

export function getExerciseVisualSpec(exerciseId: string): ExerciseVisualAssetSpec {
  const entry = EXERCISE_CONFIG[exerciseId] ?? {
    repdbSlug: 'bench-press',
    primary: ['midChest'] as MuscleGroupKey[],
    secondary: [],
    cam: 'iso' as const,
  };
  const primaryMuscleKey = entry.primary[0] ?? 'midChest';
  return {
    exerciseId,
    repdbSlug: entry.repdbSlug,
    isProofOfConcept: POC_EXERCISE_IDS.has(exerciseId),
    thumbnailWebpUrl: `/assets/repdb/mono/${entry.repdbSlug}-peak.webp`,
    repdbStartUrl: `/assets/repdb/mono/${entry.repdbSlug}-start.webp`,
    repdbPeakUrl: `/assets/repdb/mono/${entry.repdbSlug}-peak.webp`,
    muscleDiagramUrl: `/assets/repdb/muscles/${MUSCLE_DIAGRAM_FILE[primaryMuscleKey]}`,
    exerciseGlbUrl: `/assets/models/exercises/${exerciseId}.glb`,
    sharedRigGlbUrl: '/assets/models/atlas_anatomy.glb',
    animationClipName: exerciseId,
    videoMp4Url: `/assets/exercises/videos/${exerciseId}.mp4`,
    primaryMuscles: entry.primary,
    secondaryMuscles: entry.secondary,
    cameraPreset: entry.cam,
  };
}

export type ResolvedVisualSource =
  | { kind: 'glb'; url: string; clipName?: string }
  | { kind: 'video'; url: string }
  | { kind: 'repdb'; startUrl: string; peakUrl: string; muscleUrl: string };

async function urlExistsWithBinaryContent(url: string, expectedTypePrefixes: string[]): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/xhtml')) return false;
    if (expectedTypePrefixes.length === 0) return true;
    return expectedTypePrefixes.some((p) => ct.includes(p)) || ct === '' || ct === 'application/octet-stream';
  } catch {
    return false;
  }
}

/**
 * Resolves the highest-fidelity visualization source:
 * 1) Rigged GLB 3D model if provided
 * 2) Pre-rendered MP4/WebM exercise video if provided
 * 3) Bundled RepDB Start/Peak WebP renders + anatomical muscle map
 */
export async function resolveExerciseVisualSource(
  spec: ExerciseVisualAssetSpec,
): Promise<ResolvedVisualSource> {
  if (await urlExistsWithBinaryContent(spec.exerciseGlbUrl, ['model/gltf-binary', 'model/gltf', 'octet-stream'])) {
    return { kind: 'glb', url: spec.exerciseGlbUrl, clipName: spec.animationClipName };
  }

  if (await urlExistsWithBinaryContent(spec.sharedRigGlbUrl, ['model/gltf-binary', 'model/gltf', 'octet-stream'])) {
    return { kind: 'glb', url: spec.sharedRigGlbUrl, clipName: spec.animationClipName };
  }

  if (await urlExistsWithBinaryContent(spec.videoMp4Url, ['video/mp4', 'video/webm'])) {
    return { kind: 'video', url: spec.videoMp4Url };
  }

  return {
    kind: 'repdb',
    startUrl: spec.repdbStartUrl,
    peakUrl: spec.repdbPeakUrl,
    muscleUrl: spec.muscleDiagramUrl,
  };
}
