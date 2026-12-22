import { experimentRecords, makeManifest, rowsToCsv, summarizeRows, type TrialRow } from './experiment.ts';

let cancelled = false;
self.onmessage = async (event: MessageEvent<{ type: 'start' | 'cancel'; commit?: string }>) => {
  if (event.data.type === 'cancel') { cancelled = true; return; }
  cancelled = false;
  const manifest = makeManifest('preview', event.data.commit ?? 'unknown', `browser ${navigator.userAgent}`);
  const rows: TrialRow[] = [];
  const total = manifest.signalTrialsPerSnr * manifest.snrDb.length + manifest.controlTrials;
  let completed = 0;
  for (const record of experimentRecords(manifest)) {
    if (cancelled) { self.postMessage({ type: 'cancelled' }); return; }
    rows.push(...record); completed++;
    if (completed % 5 === 0 || completed === total) {
      self.postMessage({ type: 'progress', completed, total });
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  self.postMessage({ type: 'complete', rows, manifest, summary: summarizeRows(rows, manifest), csv: rowsToCsv(rows) });
};
