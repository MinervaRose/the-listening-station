import { amplitudeForSnrDb, createObservation, DURATIONS_SECONDS, ENGINE_VERSION,
  frequencyForTrial, SAMPLE_RATE_HZ, type DurationSeconds, type Namespace } from './signal.ts';
import { detect, DETECTOR_VERSION, scoreDetection, STUDY_RECEIVER, type Score } from './detector.ts';

export const PROTOCOL_VERSION = 'protocol-v0.1';
export const SNR_DB = [-30, -25, -20, -15, -10] as const;
export type Condition = `snr${number}` | 'control';

export interface Manifest {
  protocolVersion: string;
  engineVersion: string;
  commit: string;
  runtime: string;
  randomAlgorithm: string;
  namespace: 'preview' | 'study';
  masterSeed: number;
  signalTrialsPerSnr: number;
  controlTrials: number;
  snrDb: readonly number[];
  durationsSeconds: readonly number[];
  bandHz: readonly [number, number];
  sampleRateHz: number;
  noiseSigma: number;
  normalization: string;
  alpha: number;
}

export interface TrialRow {
  recordId: string;
  condition: Condition;
  trial: number;
  durationSeconds: DurationSeconds;
  seedReference: string;
  injectedHz: number | null;
  peakHz: number;
  linearPower: number;
  threshold: number;
  trigger: boolean;
  recovery: boolean | null;
  outcome: Score;
}

export function makeManifest(namespace: 'preview' | 'study', commit = 'unknown',
  runtime = 'unknown'): Manifest {
  return { protocolVersion: PROTOCOL_VERSION, engineVersion: `${ENGINE_VERSION}+${DETECTOR_VERSION}`, commit, runtime,
    randomAlgorithm: 'FNV-1a UTF-8 tuple / Mulberry32 / Box-Muller v1', namespace,
    masterSeed: 220226, signalTrialsPerSnr: namespace === 'preview' ? 20 : 200,
    controlTrials: namespace === 'preview' ? 100 : 2000, snrDb: [...SNR_DB],
    durationsSeconds: [...DURATIONS_SECONDS], bandHz: [64, 448], sampleRateHz: SAMPLE_RATE_HZ,
    noiseSigma: 1, normalization: '|X[k]|^2 / (N sigma^2), unnormalised DFT, rectangular',
    alpha: 0.01 };
}

export function validateManifest(m: Manifest): void {
  if (m.namespace !== 'preview' && m.namespace !== 'study') throw new RangeError('unsupported namespace');
  const expected = makeManifest(m.namespace, m.commit, m.runtime);
  for (const key of Object.keys(expected) as (keyof Manifest)[]) {
    if (JSON.stringify(m[key]) !== JSON.stringify(expected[key]))
      throw new RangeError(`unsupported manifest field: ${key}`);
  }
}

export function* experimentRecords(manifest: Manifest): Generator<TrialRow[]> {
  validateManifest(manifest);
  const conditions = [...manifest.snrDb.map((snr) => ({ condition: `snr${snr}` as Condition,
    snr, count: manifest.signalTrialsPerSnr })),
  { condition: 'control' as Condition, snr: null, count: manifest.controlTrials }];
  for (const { condition, snr, count } of conditions) {
    for (let trial = 0; trial < count; trial++) {
      const rows: TrialRow[] = [];
      const seedReference = JSON.stringify([ENGINE_VERSION, manifest.namespace, manifest.masterSeed,
        condition, trial]);
      const identity = { namespace: manifest.namespace as Namespace,
        masterSeed: manifest.masterSeed, condition, trialIndex: trial };
      const injectedHz = snr === null ? null : frequencyForTrial(identity);
      const { observation } = createObservation({ ...identity, noiseSigma: 1,
        amplitude: snr === null ? 0 : amplitudeForSnrDb(snr, 1), frequencyHz: injectedHz ?? 64 });
      for (const durationSeconds of DURATIONS_SECONDS) {
        const decision = detect(observation.prefix(durationSeconds), STUDY_RECEIVER);
        const outcome = scoreDetection(decision, injectedHz);
        rows.push({ recordId: `${condition}:${trial}`, condition, trial, durationSeconds,
          seedReference, injectedHz, peakHz: decision.peakHz,
          linearPower: decision.linearPower, threshold: decision.threshold,
          trigger: decision.trigger, recovery: injectedHz === null ? null : outcome === 'recovery',
          outcome });
      }
      yield rows;
    }
  }
}

export function runExperiment(manifest: Manifest): TrialRow[] {
  return [...experimentRecords(manifest)].flat();
}

export function wilson(successes: number, total: number, z = 1.96): [number, number] {
  if (!Number.isInteger(successes) || !Number.isInteger(total) || total < 1 ||
    successes < 0 || successes > total) throw new RangeError('invalid Wilson counts');
  const p = successes / total, z2 = z * z, denominator = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denominator;
  const margin = z * Math.sqrt(p * (1 - p) / total + z2 / (4 * total * total)) / denominator;
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}

export function summarizeRows(rows: readonly TrialRow[], manifest: Manifest) {
  const cells = [...manifest.snrDb.map((snr) => `snr${snr}`), 'control'].flatMap((condition) =>
    manifest.durationsSeconds.map((durationSeconds) => {
      const selected = rows.filter((row) => row.condition === condition && row.durationSeconds === durationSeconds);
      const successes = selected.filter((row) => condition === 'control' ? row.trigger : row.recovery).length;
      return { condition, durationSeconds, successes, total: selected.length,
        rate: successes / selected.length, wilson95: wilson(successes, selected.length) };
    }));
  const paired = manifest.snrDb.map((snr) => {
    const condition = `snr${snr}`;
    const byId = new Map<string, { first?: boolean; last?: boolean }>();
    for (const row of rows.filter((r) => r.condition === condition && (r.durationSeconds === 1 || r.durationSeconds === 8))) {
      const pair = byId.get(row.recordId) ?? {};
      if (row.durationSeconds === 1) pair.first = row.recovery ?? false;
      else pair.last = row.recovery ?? false;
      byId.set(row.recordId, pair);
    }
    let gains = 0, losses = 0;
    for (const pair of byId.values()) {
      if (pair.first === undefined || pair.last === undefined) throw new Error('incomplete paired record');
      if (!pair.first && pair.last) gains++;
      if (pair.first && !pair.last) losses++;
    }
    return { condition, gains, losses, total: byId.size,
      changePercentagePoints: 100 * (gains - losses) / byId.size };
  });
  return { cells, paired };
}

export const CSV_HEADERS = ['record_id', 'condition', 'trial', 'duration_s', 'seed_reference',
  'injected_hz', 'peak_hz', 'linear_power', 'threshold', 'trigger', 'recovery', 'outcome'] as const;
export function rowsToCsv(rows: readonly TrialRow[]): string {
  const escape = (value: string | number | boolean | null) => {
    if (value === null) return '';
    const s = String(value);
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [CSV_HEADERS.join(','), ...rows.map((r) => [r.recordId, r.condition, r.trial,
    r.durationSeconds, r.seedReference, r.injectedHz, r.peakHz, r.linearPower,
    r.threshold, r.trigger, r.recovery, r.outcome].map(escape).join(','))].join('\n') + '\n';
}

export function csvToRows(csv: string): TrialRow[] {
  const lines = csv.trimEnd().split(/\r?\n/);
  if (lines.shift() !== CSV_HEADERS.join(',')) throw new Error('unexpected CSV header');
  return lines.map((line) => {
    const fields = line.match(/(?:"(?:[^"]|"")*"|[^,]*)(?:,|$)/g)?.map((field) => {
      const raw = field.endsWith(',') ? field.slice(0, -1) : field;
      return raw.startsWith('"') ? raw.slice(1, -1).replaceAll('""', '"') : raw;
    }) ?? [];
    const [recordId, condition, trial, duration, seedReference, injected, peak,
      power, threshold, trigger, recovery, outcome] = fields;
    return { recordId, condition: condition as Condition, trial: Number(trial),
      durationSeconds: Number(duration) as DurationSeconds, seedReference,
      injectedHz: injected === '' ? null : Number(injected), peakHz: Number(peak),
      linearPower: Number(power), threshold: Number(threshold), trigger: trigger === 'true',
      recovery: recovery === '' ? null : recovery === 'true', outcome: outcome as Score };
  });
}
