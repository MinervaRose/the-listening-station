import { describe, expect, it } from 'vitest';
import { csvToRows, makeManifest, rowsToCsv, runExperiment, summarizeRows, wilson,
  type TrialRow } from '../src/experiment.ts';

describe('experiment accounting and replay', () => {
  it('matches hand-calculated Wilson and paired cases', () => {
    expect(wilson(0, 4)).toEqual([0, expect.closeTo(0.4899000204, 9)]);
    expect(wilson(4, 4)).toEqual([expect.closeTo(0.5100999796, 9), 1]);
    const manifest = { ...makeManifest('preview'), snrDb: [-20], durationsSeconds: [1, 8] };
    const row = (id: string, seconds: 1 | 8, recovery: boolean): TrialRow => ({
      recordId: id, condition: 'snr-20', trial: Number(id.slice(-1)),
      durationSeconds: seconds, seedReference: id, injectedHz: 128, peakHz: 128,
      linearPower: 1, threshold: 10, trigger: recovery, recovery,
      outcome: recovery ? 'recovery' : 'miss',
    });
    const pairs = [[false, true], [true, false], [false, true], [true, true]];
    const rows = pairs.flatMap(([first, last], i) => [row(`r${i}`, 1, first), row(`r${i}`, 8, last)]);
    for (const seconds of [1, 8] as const) rows.push({ ...row('control:0', seconds, false),
      condition: 'control', injectedHz: null, recovery: null, outcome: 'control-clear' });
    const summary = summarizeRows(rows, manifest);
    expect(summary.paired[0]).toEqual({ condition: 'snr-20', gains: 2, losses: 1,
      total: 4, changePercentagePoints: 25 });
    expect(summary.cells[0].successes).toBe(2);
  });

  it('produces 800 preview rows in 200 records and replays saved CSV', () => {
    const manifest = makeManifest('preview', 'test-commit', 'test-runtime');
    const first = runExperiment(manifest);
    expect(first).toHaveLength(800);
    expect(new Set(first.map((row) => row.recordId)).size).toBe(200);
    expect(first.filter((r) => r.condition === 'control')).toHaveLength(400);
    const saved = csvToRows(rowsToCsv(first));
    expect(saved).toEqual(first);
    expect(runExperiment(manifest)).toEqual(saved);
    expect(summarizeRows(saved, manifest)).toEqual(summarizeRows(first, manifest));
  }, 120_000);
});
