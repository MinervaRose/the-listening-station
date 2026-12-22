import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeManifest, runExperiment, rowsToCsv, csvToRows, summarizeRows, validateManifest } from '../src/experiment.ts';

const [mode = 'preview', argument] = process.argv.slice(2);
if (!['preview', 'full', 'replay'].includes(mode))
  throw new Error('Usage: npm run experiment -- preview|full|replay [manifest.json]');
if (mode === 'replay' && !argument) throw new Error('Replay requires a manifest path');
const engineFiles = ['src/signal.ts', 'src/fft.ts', 'src/detector.ts', 'src/frames.ts', 'src/experiment.ts'];
const dirtyEngine = execFileSync('git', ['status', '--porcelain', '--', ...engineFiles], { encoding: 'utf8' }).trim();
if (mode === 'full' && dirtyEngine) throw new Error('Commit scientific engine changes before the full study');
const commit = execFileSync('git', ['log', '-1', '--format=%H', '--', ...engineFiles], { encoding: 'utf8' }).trim();
const manifest = mode === 'replay' ? JSON.parse(readFileSync(argument, 'utf8')) :
  makeManifest(mode === 'full' ? 'study' : 'preview', commit, process.version);
validateManifest(manifest);
const rows = runExperiment(manifest);
const csv = rowsToCsv(rows);
const parsed = csvToRows(csv);
if (JSON.stringify(parsed) !== JSON.stringify(rows)) throw new Error('CSV round trip mismatch');
const summary = summarizeRows(parsed, manifest);
const dir = mode === 'replay' ? join('artifacts', 'replay') :
  join('artifacts', mode === 'full' ? 'study' : 'preview');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(join(dir, 'rows.csv'), csv);
writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(`${mode}: ${rows.length} rows, ${new Set(rows.map((r) => r.recordId)).size} records -> ${dir}`);
console.log(JSON.stringify(summary));
