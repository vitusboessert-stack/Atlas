import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_TEMPLATES } from '../data/exercises';
import type {
  BodyMeasurement,
  CustomExercise,
  UserProfile,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/atlas';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanData: Record<string, unknown> = {
      uid,
      displayName: profile.displayName.trim().slice(0, 80),
      email: profile.email.trim().slice(0, 160),
      preferredUnit: profile.preferredUnit,
      fitnessGoal: profile.fitnessGoal,
      experienceLevel: profile.experienceLevel,
      weeklyTargetDays: profile.weeklyTargetDays,
      onboardingCompleted: profile.onboardingCompleted,
      updatedAt: serverTimestamp(),
    };

    if (profile.avatarDataUrl) {
      cleanData.avatarDataUrl = profile.avatarDataUrl.slice(0, 240000);
    }
    if (typeof profile.targetBenchKg === 'number' && profile.targetBenchKg >= 0) {
      cleanData.targetBenchKg = profile.targetBenchKg;
    }
    if (typeof profile.targetSquatKg === 'number' && profile.targetSquatKg >= 0) {
      cleanData.targetSquatKg = profile.targetSquatKg;
    }
    if (typeof profile.targetDeadliftKg === 'number' && profile.targetDeadliftKg >= 0) {
      cleanData.targetDeadliftKg = profile.targetDeadliftKg;
    }

    if (isNew) {
      cleanData.createdAt = serverTimestamp();
      await setDoc(doc(db, 'users', uid), cleanData);
    } else {
      await updateDoc(doc(db, 'users', uid), cleanData);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updatePreferredUnit(uid: string, unit: WeightUnit): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredUnit: unit,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMeasurements(uid: string): Promise<BodyMeasurement[]> {
  const path = `users/${uid}/measurements`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('recordedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BodyMeasurement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addBodyMeasurement(
  uid: string,
  measurement: Omit<BodyMeasurement, 'id' | 'ownerId' | 'createdAt'>,
): Promise<BodyMeasurement> {
  const id = makeId('meas');
  const path = `users/${uid}/measurements/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      recordedAt: measurement.recordedAt,
      heightCm: measurement.heightCm,
      weightKg: measurement.weightKg,
      createdAt: serverTimestamp(),
    };
    if (typeof measurement.bodyFatPct === 'number' && measurement.bodyFatPct > 0) {
      payload.bodyFatPct = measurement.bodyFatPct;
    }
    if (typeof measurement.chestCm === 'number' && measurement.chestCm > 0) {
      payload.chestCm = measurement.chestCm;
    }
    if (typeof measurement.waistCm === 'number' && measurement.waistCm > 0) {
      payload.waistCm = measurement.waistCm;
    }
    if (typeof measurement.armCm === 'number' && measurement.armCm > 0) {
      payload.armCm = measurement.armCm;
    }
    if (typeof measurement.thighCm === 'number' && measurement.thighCm > 0) {
      payload.thighCm = measurement.thighCm;
    }
    if (typeof measurement.shoulderCm === 'number' && measurement.shoulderCm > 0) {
      payload.shoulderCm = measurement.shoulderCm;
    }
    await setDoc(doc(db, 'users', uid, 'measurements', id), payload);
    return {
      id,
      ownerId: uid,
      ...measurement,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchTemplates(uid: string): Promise<WorkoutTemplate[]> {
  const path = `users/${uid}/templates`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkoutTemplate, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedStarterTemplatesIfEmpty(uid: string): Promise<WorkoutTemplate[]> {
  const existing = await fetchTemplates(uid);
  if (existing.length > 0) return existing;

  const path = `users/${uid}/templates`;
  try {
    const batch = writeBatch(db);
    const created: WorkoutTemplate[] = [];
    for (const seed of STARTER_TEMPLATES) {
      const id = makeId('tpl');
      const ref = doc(db, 'users', uid, 'templates', id);
      batch.set(ref, {
        ownerId: uid,
        name: seed.name,
        folder: seed.folder,
        exercises: seed.exercises,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created.push({
        id,
        ownerId: uid,
        name: seed.name,
        folder: seed.folder,
        exercises: seed.exercises,
      });
    }
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureExampleTemplates(
  uid: string,
  existing: WorkoutTemplate[],
): Promise<WorkoutTemplate[]> {
  if (existing.length === 0) return existing;
  const existingNames = new Set(existing.map((t) => `${t.folder || ''}::${t.name}`));
  const missingExamples = STARTER_TEMPLATES.filter(
    (seed) =>
      seed.folder === 'Example Templates' &&
      !existingNames.has(`${seed.folder}::${seed.name}`),
  );
  if (missingExamples.length === 0) return existing;

  const path = `users/${uid}/templates`;
  try {
    const batch = writeBatch(db);
    const added: WorkoutTemplate[] = [];
    for (const seed of missingExamples) {
      const id = makeId('tpl');
      const ref = doc(db, 'users', uid, 'templates', id);
      batch.set(ref, {
        ownerId: uid,
        name: seed.name,
        folder: seed.folder,
        exercises: seed.exercises,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added.push({
        id,
        ownerId: uid,
        name: seed.name,
        folder: seed.folder,
        exercises: seed.exercises,
      });
    }
    await batch.commit();
    return [...existing, ...added];
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createWorkoutTemplate(
  uid: string,
  tpl: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<WorkoutTemplate> {
  const id = makeId('tpl');
  const path = `users/${uid}/templates/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'templates', id), {
      ownerId: uid,
      name: tpl.name.trim().slice(0, 80),
      folder: tpl.folder || 'My Templates',
      exercises: tpl.exercises.slice(0, 25),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ownerId: uid, ...tpl };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWorkoutTemplate(uid: string, templateId: string): Promise<void> {
  const path = `users/${uid}/templates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchWorkouts(uid: string): Promise<WorkoutLog[]> {
  const path = `users/${uid}/workouts`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('finishedAt', 'desc'),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkoutLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWorkoutLog(
  uid: string,
  workout: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>,
): Promise<WorkoutLog> {
  const id = makeId('wrk');
  const path = `users/${uid}/workouts/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: workout.title.trim().slice(0, 100) || 'Atlas Workout',
      startedAt: workout.startedAt,
      finishedAt: workout.finishedAt,
      durationSeconds: Math.max(0, Math.round(workout.durationSeconds)),
      unitAtLog: workout.unitAtLog,
      totalVolumeKg: Math.max(0, Math.round(workout.totalVolumeKg * 100) / 100),
      exercises: workout.exercises.slice(0, 30),
      createdAt: serverTimestamp(),
    };
    if (workout.templateId) {
      payload.templateId = workout.templateId;
    }
    if (workout.notes && workout.notes.trim()) {
      payload.notes = workout.notes.trim().slice(0, 500);
    }

    await setDoc(doc(db, 'users', uid, 'workouts', id), payload);

    if (workout.templateId) {
      try {
        await updateDoc(doc(db, 'users', uid, 'templates', workout.templateId), {
          lastUsedAt: workout.finishedAt,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if template was deleted
      }
    }

    return { id, ownerId: uid, ...workout };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWorkoutLog(uid: string, workoutId: string): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importWorkoutLogsBatch(
  uid: string,
  workouts: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[],
): Promise<WorkoutLog[]> {
  const path = `users/${uid}/workouts`;
  try {
    const imported: WorkoutLog[] = [];
    // Process in chunks of 400 for Firestore batch limit
    for (let i = 0; i < workouts.length; i += 400) {
      const chunk = workouts.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const w of chunk) {
        const id = makeId('imp');
        const ref = doc(db, 'users', uid, 'workouts', id);
        batch.set(ref, {
          ownerId: uid,
          title: w.title.trim().slice(0, 100) || 'Importiertes Workout',
          startedAt: w.startedAt,
          finishedAt: w.finishedAt,
          durationSeconds: Math.max(0, Math.round(w.durationSeconds)),
          unitAtLog: w.unitAtLog,
          totalVolumeKg: Math.max(0, Math.round(w.totalVolumeKg * 100) / 100),
          exercises: w.exercises.slice(0, 30),
          notes: (w.notes || '').slice(0, 500),
          createdAt: serverTimestamp(),
        });
        imported.push({ id, ownerId: uid, ...w });
      }
      await batch.commit();
    }
    return imported;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomExercises(uid: string): Promise<CustomExercise[]> {
  const path = `users/${uid}/customExercises`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomExercise, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomExercise(
  uid: string,
  ex: Omit<CustomExercise, 'id' | 'ownerId' | 'createdAt'>,
): Promise<CustomExercise> {
  const id = makeId('cus');
  const path = `users/${uid}/customExercises/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'customExercises', id), {
      ownerId: uid,
      name: ex.name.trim().slice(0, 100),
      bodyPart: ex.bodyPart,
      category: ex.category,
      tips: ex.tips.slice(0, 10),
      createdAt: serverTimestamp(),
    });
    return { id, ownerId: uid, ...ex };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
