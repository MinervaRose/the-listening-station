import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { csvToRows } from '../src/experiment.ts';
import { amplitudeForSnrDb, createObservation, frequencyForTrial } from '../src/signal.ts';
import { detect, scoreDetection, STUDY_RECEIVER } from '../src/detector.ts';

const manifest = JSON.parse(readFileSync('artifacts/study/manifest.json', 'utf8'));
const rows = csvToRows(readFileSync('artifacts/study/rows.csv', 'utf8'));
const saved = JSON.parse(readFileSync('artifacts/study/summary.json', 'utf8'));
const engineFiles = ['src/signal.ts', 'src/fft.ts', 'src/detector.ts', 'src/frames.ts', 'src/experiment.ts'];
const revision = execFileSync('git', ['log', '-1', '--format=%H', '--', ...engineFiles], { encoding: 'utf8' }).trim();
function check(ok, message) { if (!ok) throw Error(message); }
check(manifest.commit === revision && /^[0-9a-f]{40}$/.test(revision), 'engine revision');
check(manifest.namespace === 'study' && manifest.runtime === process.version, 'study runtime');
check(rows.length === 12000 && new Set(rows.map(row => row.recordId)).size === 3000, 'study totals');

const byRecord = new Map();
for (const row of rows) {
  const record = byRecord.get(row.recordId) ?? [];
  record.push(row); byRecord.set(row.recordId, record);
}
for (const record of byRecord.values()) check(record.length === 4 &&
  [1, 2, 4, 8].every((duration, i) => record[i].durationSeconds === duration), 'four ordered prefixes');

function interval(hits, n) {
  const z = 1.96, p = hits / n, d = 1 + z * z / n;
  const center = (p + z * z / (2 * n)) / d;
  const margin = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}
for (const cell of saved.cells) {
  const selected = rows.filter(row => row.condition === cell.condition && row.durationSeconds === cell.durationSeconds);
  const hits = selected.reduce((n, row) => n + Number(cell.condition === 'control' ? row.trigger : row.recovery), 0);
  check(selected.length === cell.total && hits === cell.successes && hits / selected.length === cell.rate, 'cell counts');
  check(interval(hits, selected.length).every((value, i) => Math.abs(value - cell.wilson95[i]) < 1e-14), 'Wilson interval');
}
for (const pair of saved.paired) {
  const records = [...byRecord.values()].filter(record => record[0].condition === pair.condition);
  const gains = records.filter(record => !record[0].recovery && record[3].recovery).length;
  const losses = records.filter(record => record[0].recovery && !record[3].recovery).length;
  check(records.length === pair.total && gains === pair.gains && losses === pair.losses &&
    100 * (gains - losses) / records.length === pair.changePercentagePoints, 'paired change');
}

let replayed = 0;
for (const condition of [...manifest.snrDb.map(snr => `snr${snr}`), 'control']) {
  for (const trial of condition === 'control' ? [0, 1000, 1999] : [0, 100, 199]) {
    const identity = { namespace: 'study', masterSeed: manifest.masterSeed, condition, trialIndex: trial };
    const injectedHz = condition === 'control' ? null : frequencyForTrial(identity);
    const amplitude = condition === 'control' ? 0 : amplitudeForSnrDb(Number(condition.slice(3)), 1);
    const observation = createObservation({ ...identity, amplitude, noiseSigma: 1, frequencyHz: injectedHz ?? 64 }).observation;
    const record = byRecord.get(`${condition}:${trial}`);
    for (const row of record) {
      const decision = detect(observation.prefix(row.durationSeconds), STUDY_RECEIVER);
      check(decision.peakHz === row.peakHz && decision.trigger === row.trigger &&
        Math.abs(decision.linearPower - row.linearPower) < 1e-12 &&
        decision.threshold === row.threshold && scoreDetection(decision, injectedHz) === row.outcome,
        `replay ${condition}:${trial}:${row.durationSeconds}`);
      replayed++;
    }
  }
}
console.log(`Verified ${rows.length} rows, ${byRecord.size} records, 24 independent cells, 5 paired comparisons, ${replayed} replayed decisions; engine ${revision}.`);
