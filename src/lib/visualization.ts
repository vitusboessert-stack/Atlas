import abWheelStartImg from '../assets/images/poc_ab_wheel_start_1796720984507.jpg';
import abWheelPeakImg from '../assets/images/poc_ab_wheel_peak_1796720985370.jpg';
import benchPressStartImg from '../assets/images/poc_bench_press_start_1796720986026.jpg';
import benchPressPeakImg from '../assets/images/poc_bench_press_peak_1796720987066.jpg';
import backExtensionStartImg from '../assets/images/poc_back_extension_start_1796720986782.jpg';
import backExtensionPeakImg from '../assets/images/poc_back_extension_peak_1796720986598.jpg';
import squatStartImg from '../assets/images/studio_squat_start_1796721963323.jpg';
import squatPeakImg from '../assets/images/studio_squat_peak_1796721962432.jpg';
import deadliftStartImg from '../assets/images/studio_deadlift_start_1796721962780.jpg';
import deadliftPeakImg from '../assets/images/studio_deadlift_peak_1796721964598.jpg';
import latPulldownStartImg from '../assets/images/studio_lat_pulldown_start_1796721962670.jpg';
import latPulldownPeakImg from '../assets/images/studio_lat_pulldown_peak_1796721962574.jpg';
import overheadPressImg from '../assets/images/studio_overhead_press_1796722425392.jpg';
import bicepCurlImg from '../assets/images/studio_bicep_curl_1796722427957.jpg';
import tricepsPushdownImg from '../assets/images/studio_triceps_pushdown_1796722428796.jpg';
import seatedRowImg from '../assets/images/studio_seated_row_1796722429536.jpg';
import legExtensionImg from '../assets/images/studio_leg_extension_1796722429132.jpg';
import chestFlyImg from '../assets/images/studio_chest_fly_1796722431245.jpg';
import inclinePressImg from '../assets/images/studio_incline_press_1796722682523.jpg';
import lateralRaiseImg from '../assets/images/studio_lateral_raise_1796722682175.jpg';
import pullUpImg from '../assets/images/studio_pull_up_1796722687510.jpg';
import dbRowImg from '../assets/images/studio_db_row_1796722684091.jpg';
import hipThrustImg from '../assets/images/studio_hip_thrust_1796722684120.jpg';
import legCurlImg from '../assets/images/studio_leg_curl_1796722687143.jpg';
import legPressImg from '../assets/images/studio_leg_press_1796722952733.jpg';
import dipsImg from '../assets/images/studio_dips_1796722953856.jpg';
import preacherCurlImg from '../assets/images/studio_preacher_curl_1796722954386.jpg';
import skullcrusherImg from '../assets/images/studio_skullcrusher_1796722956157.jpg';
import bulgarianSplitSquatImg from '../assets/images/studio_bulgarian_split_squat_1796722956714.jpg';
import facePullImg from '../assets/images/studio_face_pull_1796722956477.jpg';
import flatLegRaiseImg from '../assets/images/studio_flat_leg_raise_1796723060339.jpg';
import calfRaiseImg from '../assets/images/studio_calf_raise_1796723061004.jpg';
import shrugImg from '../assets/images/studio_shrug_1796723062355.jpg';
import reverseFlyImg from '../assets/images/studio_reverse_fly_1796723061431.jpg';
import latPulloverImg from '../assets/images/studio_lat_pullover_1796723061968.jpg';
import cableFlyImg from '../assets/images/studio_cable_fly_1796723064354.jpg';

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

export const MUSCLE_REGION_LABELS: Record<MuscleGroupKey, string> = {
  upperChest: 'Pectoralis Clavicularis',
  midChest: 'Pectoralis Major',
  frontDelts: 'Deltoideus Anterior',
  sideDelts: 'Deltoideus Lateralis',
  rearDelts: 'Deltoideus Posterior',
  traps: 'Trapezius',
  lats: 'Latissimus Dorsi',
  rhomboids: 'Rhomboidei',
  lowerBack: 'Erector Spinae',
  abs: 'Rectus Abdominis',
  obliques: 'Obliquus Externus',
  biceps: 'Biceps Brachii',
  triceps: 'Triceps Brachii',
  forearms: 'Unterarmbeuger',
  glutes: 'Gluteus Maximus',
  quads: 'Quadriceps Femoris',
  hamstrings: 'Ischiocrurale Muskulatur',
  calves: 'Gastrocnemius & Soleus',
};

export interface MuscleBreakdownEntry {
  key: string;
  label: string;
  anatomicalName: string;
  role: 'primary' | 'secondary';
}

export interface StudioFramePair {
  start: string;
  peak: string;
  animated: boolean;
}

export interface ExerciseVisualAssetSpec {
  exerciseId: string;
  hasStudioRender: boolean;
  thumbnailUrl: string | null;
  studioFrames: StudioFramePair | null;
  primaryMuscles: MuscleGroupKey[];
  secondaryMuscles: MuscleGroupKey[];
}

const STUDIO_IMAGE_MAP: Record<string, StudioFramePair> = {
  ab_wheel: { start: abWheelStartImg, peak: abWheelPeakImg, animated: true },
  bench_press_barbell: { start: benchPressStartImg, peak: benchPressPeakImg, animated: true },
  back_extension: { start: backExtensionStartImg, peak: backExtensionPeakImg, animated: true },
  squat_barbell: { start: squatStartImg, peak: squatPeakImg, animated: true },
  deadlift_barbell: { start: deadliftStartImg, peak: deadliftPeakImg, animated: true },
  lat_pulldown_cable: { start: latPulldownStartImg, peak: latPulldownPeakImg, animated: true },
  overhead_press_barbell: { start: overheadPressImg, peak: overheadPressImg, animated: false },
  strict_military_press_barbell: { start: overheadPressImg, peak: overheadPressImg, animated: false },
  bicep_curl_dumbbell: { start: bicepCurlImg, peak: bicepCurlImg, animated: false },
  seated_biceps_curls: { start: bicepCurlImg, peak: bicepCurlImg, animated: false },
  triceps_pushdown_straight_bar: { start: tricepsPushdownImg, peak: tricepsPushdownImg, animated: false },
  triceps_extension_cable: { start: tricepsPushdownImg, peak: tricepsPushdownImg, animated: false },
  seated_row_machine: { start: seatedRowImg, peak: seatedRowImg, animated: false },
  leg_extension_machine: { start: legExtensionImg, peak: legExtensionImg, animated: false },
  chest_fly_butterfly: { start: chestFlyImg, peak: chestFlyImg, animated: false },
  cable_fly: { start: cableFlyImg, peak: cableFlyImg, animated: false },
  incline_dumbbell_press: { start: inclinePressImg, peak: inclinePressImg, animated: false },
  incline_bench_press_barbell: { start: inclinePressImg, peak: inclinePressImg, animated: false },
  incline_chest_press_machine: { start: inclinePressImg, peak: inclinePressImg, animated: false },
  chest_press_machine: { start: benchPressPeakImg, peak: benchPressPeakImg, animated: false },
  seated_lateral_raises: { start: lateralRaiseImg, peak: lateralRaiseImg, animated: false },
  pull_up: { start: pullUpImg, peak: pullUpImg, animated: false },
  bent_over_row_dumbbell: { start: dbRowImg, peak: dbRowImg, animated: false },
  hip_thrust_barbell: { start: hipThrustImg, peak: hipThrustImg, animated: false },
  leg_curl_machine: { start: legCurlImg, peak: legCurlImg, animated: false },
  romanian_deadlift_barbell: { start: deadliftStartImg, peak: deadliftStartImg, animated: false },
  arnold_press_dumbbell: { start: overheadPressImg, peak: overheadPressImg, animated: false },
  hammer_curl_dumbbell: { start: bicepCurlImg, peak: bicepCurlImg, animated: false },
  leg_press_machine: { start: legPressImg, peak: legPressImg, animated: false },
  dip_bodyweight: { start: dipsImg, peak: dipsImg, animated: false },
  preacher_curls: { start: preacherCurlImg, peak: preacherCurlImg, animated: false },
  skullcrusher_barbell_dumbbell: { start: skullcrusherImg, peak: skullcrusherImg, animated: false },
  bulgarian_split_squat: { start: bulgarianSplitSquatImg, peak: bulgarianSplitSquatImg, animated: false },
  face_pull_cable: { start: facePullImg, peak: facePullImg, animated: false },
  flat_leg_raise: { start: flatLegRaiseImg, peak: flatLegRaiseImg, animated: false },
  standing_calf_raise_dumbbell: { start: calfRaiseImg, peak: calfRaiseImg, animated: false },
  shrug_dumbbell: { start: shrugImg, peak: shrugImg, animated: false },
  reverse_fly: { start: reverseFlyImg, peak: reverseFlyImg, animated: false },
  lat_pullover: { start: latPulloverImg, peak: latPulloverImg, animated: false },
};

const EXERCISE_CONFIG: Record<
  string,
  {
    primary: MuscleGroupKey[];
    secondary: MuscleGroupKey[];
  }
> = {
  ab_wheel: { primary: ['abs'], secondary: ['lats', 'frontDelts'] },
  arnold_press_dumbbell: { primary: ['frontDelts', 'sideDelts'], secondary: ['triceps', 'traps'] },
  back_extension: { primary: ['lowerBack', 'glutes'], secondary: ['hamstrings'] },
  bench_press_barbell: { primary: ['midChest', 'upperChest'], secondary: ['frontDelts', 'triceps'] },
  bent_over_row_dumbbell: { primary: ['lats', 'rhomboids'], secondary: ['rearDelts', 'biceps'] },
  bicep_curl_dumbbell: { primary: ['biceps'], secondary: ['forearms'] },
  bulgarian_split_squat: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  cable_fly: { primary: ['midChest'], secondary: ['frontDelts'] },
  deadlift_barbell: { primary: ['glutes', 'hamstrings'], secondary: ['lowerBack', 'traps', 'forearms'] },
  dip_bodyweight: { primary: ['midChest', 'triceps'], secondary: ['frontDelts'] },
  face_pull_cable: { primary: ['rearDelts'], secondary: ['traps', 'rhomboids'] },
  flat_leg_raise: { primary: ['abs'], secondary: ['obliques'] },
  hammer_curl_dumbbell: { primary: ['biceps', 'forearms'], secondary: [] },
  hip_thrust_barbell: { primary: ['glutes'], secondary: ['hamstrings'] },
  incline_chest_press_machine: { primary: ['upperChest'], secondary: ['frontDelts', 'triceps'] },
  incline_dumbbell_press: { primary: ['upperChest'], secondary: ['frontDelts', 'triceps'] },
  lat_pulldown_cable: { primary: ['lats'], secondary: ['biceps', 'rhomboids'] },
  leg_curl_machine: { primary: ['hamstrings'], secondary: ['calves'] },
  leg_extension_machine: { primary: ['quads'], secondary: [] },
  leg_press_machine: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  overhead_press_barbell: { primary: ['frontDelts', 'sideDelts'], secondary: ['triceps', 'traps'] },
  pull_up: { primary: ['lats'], secondary: ['biceps', 'rhomboids'] },
  romanian_deadlift_barbell: { primary: ['hamstrings', 'glutes'], secondary: ['lowerBack', 'forearms'] },
  seated_lateral_raises: { primary: ['sideDelts'], secondary: ['traps'] },
  seated_row_machine: { primary: ['lats', 'rhomboids'], secondary: ['rearDelts', 'biceps'] },
  squat_barbell: { primary: ['quads', 'glutes'], secondary: ['lowerBack', 'abs'] },
  standing_calf_raise_dumbbell: { primary: ['calves'], secondary: [] },
  strict_military_press_barbell: { primary: ['frontDelts'], secondary: ['sideDelts', 'triceps'] },
  triceps_extension_cable: { primary: ['triceps'], secondary: ['forearms'] },
  triceps_pushdown_straight_bar: { primary: ['triceps'], secondary: ['forearms'] },
  skullcrusher_barbell_dumbbell: { primary: ['triceps'], secondary: ['forearms'] },
  shrug_dumbbell: { primary: ['traps'], secondary: ['forearms'] },
  seated_biceps_curls: { primary: ['biceps'], secondary: ['forearms'] },
  preacher_curls: { primary: ['biceps'], secondary: ['forearms'] },
  reverse_fly: { primary: ['rearDelts'], secondary: ['rhomboids', 'traps'] },
  lat_pullover: { primary: ['lats'], secondary: ['triceps', 'abs'] },
  chest_fly_butterfly: { primary: ['midChest', 'upperChest'], secondary: ['frontDelts'] },
  incline_bench_press_barbell: { primary: ['upperChest'], secondary: ['frontDelts', 'triceps'] },
  chest_press_machine: { primary: ['midChest', 'upperChest'], secondary: ['frontDelts', 'triceps'] },
};

export function getMuscleDiagramsForSpec(spec: {
  primaryMuscles: MuscleGroupKey[];
  secondaryMuscles: MuscleGroupKey[];
}): MuscleBreakdownEntry[] {
  const seen = new Set<MuscleGroupKey>();
  const entries: MuscleBreakdownEntry[] = [];

  const add = (muscle: MuscleGroupKey, role: 'primary' | 'secondary') => {
    if (seen.has(muscle)) return;
    seen.add(muscle);
    entries.push({
      key: `${role}_${muscle}`,
      label: MUSCLE_LABELS[muscle],
      anatomicalName: MUSCLE_REGION_LABELS[muscle],
      role,
    });
  };

  spec.primaryMuscles.forEach((m) => add(m, 'primary'));
  spec.secondaryMuscles.forEach((m) => add(m, 'secondary'));
  return entries;
}

export function getExerciseVisualSpec(exerciseId: string): ExerciseVisualAssetSpec {
  const entry = EXERCISE_CONFIG[exerciseId] ?? {
    primary: ['midChest'] as MuscleGroupKey[],
    secondary: [],
  };
  const studioFrames = STUDIO_IMAGE_MAP[exerciseId] ?? null;

  return {
    exerciseId,
    hasStudioRender: Boolean(studioFrames),
    thumbnailUrl: studioFrames ? studioFrames.peak : null,
    studioFrames,
    primaryMuscles: entry.primary,
    secondaryMuscles: entry.secondary,
  };
}
