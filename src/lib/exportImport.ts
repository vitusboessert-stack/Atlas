import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  BodyMeasurement,
  ExerciseDefinition,
  LoggedExercise,
  UserProfile,
  WeightUnit,
  WorkoutLog,
} from '../types/atlas';
import { formatDuration, formatWeightValue, fromDisplayWeight, toDisplayWeight } from './units';

export function exportWorkoutsToExcel(
  workouts: WorkoutLog[],
  measurements: BodyMeasurement[],
  profile: UserProfile,
  unit: WeightUnit,
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Workout Sets (round-trip import compatible!)
  const workoutRows: Record<string, string | number>[] = [];
  for (const w of workouts) {
    const dateStr = new Date(w.finishedAt).toISOString().slice(0, 10);
    for (const ex of w.exercises) {
      ex.sets.forEach((s, idx) => {
        workoutRows.push({
          Datum: dateStr,
          Workout: w.title,
          DauerMinuten: Math.round(w.durationSeconds / 60),
          Uebung: ex.exerciseName,
          ExerciseId: ex.exerciseId,
          Satz: idx + 1,
          Typ: s.isWarmup ? 'Warmup' : 'Working',
          GewichtKg: Math.round(s.weightKg * 100) / 100,
          GewichtLbs: toDisplayWeight(s.weightKg, 'lbs'),
          Reps: s.reps,
          VolumenKg: Math.round(s.weightKg * s.reps * 100) / 100,
          Abgehakt: s.completed ? 'Ja' : 'Nein',
        });
      });
    }
  }

  const wsWorkouts = XLSX.utils.json_to_sheet(
    workoutRows.length > 0
      ? workoutRows
      : [{ Datum: '', Workout: 'Keine Workouts vorhanden', Uebung: '', Satz: 0, GewichtKg: 0, Reps: 0 }],
  );
  XLSX.utils.book_append_sheet(wb, wsWorkouts, 'Workouts');

  // Sheet 2: Body Measurements
  const measRows = measurements.map((m) => ({
    Datum: new Date(m.recordedAt).toISOString().slice(0, 10),
    GroesseCm: m.heightCm,
    GewichtKg: m.weightKg,
    GewichtAnzeige: `${formatWeightValue(m.weightKg, unit)} ${unit}`,
    KoerperfettPct: m.bodyFatPct ?? '',
    BrustCm: m.chestCm ?? '',
    TailleCm: m.waistCm ?? '',
    ArmCm: m.armCm ?? '',
    OberschenkelCm: m.thighCm ?? '',
    SchulternCm: m.shoulderCm ?? '',
  }));

  const wsMeas = XLSX.utils.json_to_sheet(
    measRows.length > 0 ? measRows : [{ Datum: '', GewichtKg: '' }],
  );
  XLSX.utils.book_append_sheet(wb, wsMeas, 'Koerpermasse');

  const filename = `Atlas_Trainingsdaten_${profile.displayName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportWorkoutsToPDF(
  workouts: WorkoutLog[],
  measurements: BodyMeasurement[],
  profile: UserProfile,
  unit: WeightUnit,
): void {
  const doc = new jsPDF();

  // Header
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('ATLAS — Krafttraining & Performance Report', 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(180, 180, 190);
  doc.text(
    `Athlet: ${profile.displayName}  |  Einheit: ${unit.toUpperCase()}  |  Export: ${new Date().toLocaleDateString('de-DE')}`,
    14,
    24,
  );

  let yPos = 42;
  doc.setTextColor(20, 20, 20);
  doc.setFontSize(12);
  doc.text(`Absolvierte Workouts: ${workouts.length}`, 14, yPos);
  yPos += 6;

  if (measurements[0]) {
    const latest = measurements[0];
    doc.setFontSize(10);
    doc.text(
      `Aktuelle Maße: ${formatWeightValue(latest.weightKg, unit)} ${unit}  |  ${latest.heightCm} cm` +
        (latest.bodyFatPct ? `  |  KFA: ${latest.bodyFatPct}%` : ''),
      14,
      yPos,
    );
    yPos += 8;
  }

  const tableBody: (string | number)[][] = [];
  for (const w of workouts) {
    const dateStr = new Date(w.finishedAt).toLocaleDateString('de-DE');
    for (const ex of w.exercises) {
      const setsSummary = ex.sets
        .filter((s) => s.reps > 0)
        .map((s) => `${formatWeightValue(s.weightKg, unit)} ${unit} × ${s.reps}`)
        .join(', ');
      tableBody.push([
        dateStr,
        w.title,
        formatDuration(w.durationSeconds),
        ex.exerciseName,
        setsSummary || '—',
      ]);
    }
  }

  autoTable(doc, {
    startY: yPos,
    head: [['Datum', 'Workout', 'Dauer', 'Übung', 'Sätze']],
    body: tableBody.length > 0 ? tableBody : [['—', 'Noch keine Workouts protokolliert', '—', '—', '—']],
    theme: 'grid',
    headStyles: { fillColor: [10, 132, 255], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: 30 },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 32 },
      2: { cellWidth: 16 },
      3: { cellWidth: 48 },
      4: { cellWidth: 'auto' },
    },
  });

  doc.save(
    `Atlas_Report_${profile.displayName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );
}

function parseLocaleNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (val === null || val === undefined) return NaN;
  const cleaned = String(val).trim().replace(',', '.');
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function parseDurationMinutes(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const raw = String(val ?? '').trim().toLowerCase();
  if (!raw) return 45;
  const hMatch = raw.match(/(\d+)\s*h/);
  const mMatch = raw.match(/(\d+)\s*m/);
  if (hMatch || mMatch) {
    return (hMatch ? Number(hMatch[1]) * 60 : 0) + (mMatch ? Number(mMatch[1]) : 0);
  }
  const num = parseLocaleNumber(raw);
  return Number.isFinite(num) ? num : 45;
}

/**
 * Parses uploaded Excel (.xlsx / .xls / .csv) workout logs into Atlas WorkoutLog drafts.
 * Supports Atlas export format as well as Strong / Hevy / generic CSV exports.
 * Imported entries populate the historical workout database only (never modifying templates).
 */
export async function parseExcelWorkouts(
  file: File,
  catalog: ExerciseDefinition[],
  fallbackUnit: WeightUnit,
): Promise<Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Die Datei enthält keine Tabelle.');
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheetName]);
  if (rows.length === 0) {
    throw new Error('Keine Trainingszeilen in der Datei gefunden.');
  }

  const grouped = new Map<
    string,
    {
      dateIso: string;
      title: string;
      durationSeconds: number;
      exercises: Map<string, LoggedExercise>;
    }
  >();

  for (const row of rows) {
    const rawDate = String(
      row.Datum ?? row.Date ?? row['Start Time'] ?? row.start_time ?? new Date().toISOString().slice(0, 10),
    ).trim();
    const rawTitle = String(
      row.Workout ?? row['Workout Name'] ?? row.Title ?? row.title ?? 'Importiertes Workout',
    ).trim();
    const rawExName = String(
      row.Uebung ?? row['Übung'] ?? row['Exercise Name'] ?? row.Exercise ?? row.exercise_title ?? '',
    ).trim();
    if (!rawExName) continue;

    const rawSetOrder = String(row['Set Order'] ?? row.Typ ?? row.set_type ?? '').trim().toLowerCase();
    if (rawSetOrder === 'rest timer' || rawSetOrder === 'note') continue;

    const rawExId = String(row.ExerciseId ?? '').trim();
    const matchedDef = catalog.find(
      (c) => c.id === rawExId || c.name.toLowerCase() === rawExName.toLowerCase(),
    );
    const exerciseId =
      matchedDef?.id ||
      rawExName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');

    const rawKg = parseLocaleNumber(row.GewichtKg ?? row['Gewicht (kg)'] ?? row['Weight (kg)'] ?? row.weight_kg);
    const rawLbs = parseLocaleNumber(row['Weight (lbs)'] ?? row.weight_lbs);
    const rawGenericWeight = parseLocaleNumber(row.Weight ?? row.Gewicht ?? 0);
    const weightKg = Number.isFinite(rawKg)
      ? rawKg
      : Number.isFinite(rawLbs)
        ? fromDisplayWeight(rawLbs, 'lbs')
        : fromDisplayWeight(Number.isFinite(rawGenericWeight) ? rawGenericWeight : 0, fallbackUnit);

    const parsedReps = parseLocaleNumber(row.Reps ?? row.Wiederholungen ?? row.reps ?? 0);
    const reps = Math.max(0, Math.round(Number.isFinite(parsedReps) ? parsedReps : 0));
    if (reps === 0 && weightKg === 0) continue;

    const durationMin = parseDurationMinutes(row.DauerMinuten ?? row.Duration);
    const parsedDate = new Date(rawDate);
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const key = `${isoDate.slice(0, 10)}__${rawTitle}`;
    let group = grouped.get(key);
    if (!group) {
      group = {
        dateIso: isoDate,
        title: rawTitle,
        durationSeconds: Math.max(60, Math.round(durationMin * 60)),
        exercises: new Map(),
      };
      grouped.set(key, group);
    }

    let exEntry = group.exercises.get(exerciseId);
    if (!exEntry) {
      exEntry = {
        exerciseId,
        exerciseName: matchedDef?.name || rawExName,
        restSeconds: matchedDef?.defaultRestSeconds || 120,
        sets: [],
      };
      group.exercises.set(exerciseId, exEntry);
    }

    exEntry.sets.push({
      id: `imp_${Date.now()}_${exEntry.sets.length}`,
      weightKg: Math.max(0, weightKg),
      reps,
      completed: true,
      isWarmup: rawSetOrder === 'warmup' || rawSetOrder === 'w',
    });
  }

  const result: Omit<WorkoutLog, 'id' | 'ownerId' | 'createdAt'>[] = [];
  for (const g of grouped.values()) {
    const exercises = Array.from(g.exercises.values());
    const totalVolumeKg = exercises.reduce(
      (sum, ex) =>
        sum + ex.sets.reduce((sSum, s) => sSum + (s.completed ? s.weightKg * s.reps : 0), 0),
      0,
    );
    result.push({
      title: g.title,
      startedAt: g.dateIso,
      finishedAt: g.dateIso,
      durationSeconds: g.durationSeconds,
      unitAtLog: fallbackUnit,
      totalVolumeKg,
      exercises,
      notes: 'Aus Excel importiert',
    });
  }

  if (result.length === 0) {
    throw new Error('Konnte keine gültigen Übungszeilen erkennen. Prüfe die Spaltennamen.');
  }

  return result;
}
