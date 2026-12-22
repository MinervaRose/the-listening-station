# The Listening Station

A local synthetic radio observation instrument. Extend one seeded recording from 1 to 8 seconds, analyse the visible prefix, investigate blind cases, export a measured observation card, and compare repeated trials. A detected line is a candidate under the stated simulation, not evidence of a physical source.

## Run on Windows

Verified on Windows with Node.js 24.24.0 and npm 11.21.3. In PowerShell, from this directory:

```powershell
$env:NODE_USE_SYSTEM_CA='1'
npm.cmd ci
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

Open `http://127.0.0.1:4173/`. For development use `npm.cmd run dev`. The built instrument runs locally without a backend, account, external font, or runtime network service. The numerical engine has no runtime package dependency. TypeScript, Vite, Vitest, and esbuild are pinned development tools in `package-lock.json`; `npm.cmd ci` reported zero audit findings at WO-006 close.

## Reproducible study

The frozen protocol uses seed 220226, five injected SNR conditions with 200 records each, and 2,000 noise-only records. Each record supplies four nested durations. The [manifest](artifacts/study/manifest.json) identifies the full committed scientific-engine revision `02ca076892bfcf22b9ec45a79fe2e075f3c0ae37`, Node runtime, random algorithm, thresholds and normalization. The original [12,000 rows](artifacts/study/rows.csv) and [summary](artifacts/study/summary.json) are retained. Run `node scripts/verify-study.mjs` to independently rebuild cell counts, Wilson intervals and paired comparisons from the CSV and replay 72 selected decisions. `npm.cmd run experiment -- full` starts a new complete run; `npm.cmd run experiment -- replay artifacts/study/manifest.json` writes a replay under `artifacts/replay/`.

| SNR | 1 s recovery | 8 s recovery | Paired gain (8 s − 1 s) |
|---|---:|---:|---:|
| −30 dB | 0/200 | 6/200 | +3 points |
| −25 dB | 0/200 | 116/200 | +58 points |
| −20 dB | 15/200 | 200/200 | +92.5 points |
| −15 dB | 177/200 | 200/200 | +11.5 points |
| −10 dB | 200/200 | 200/200 | 0 points |

Noise-only triggers were 23, 15, 15 and 13 of 2,000 at 1, 2, 4 and 8 seconds. These are separate fixed-duration false-alarm checks. The saved summary includes 95% Wilson intervals and gain/loss counts; nested observations are correlated. No study setting was adjusted after inspecting outcomes.

## Scope and evidence

The generator is a stationary integer-Hz sinusoid in white Gaussian noise, with known receiver noise scale and a rectangular cumulative spectrum. It does not model coloured noise, drift, off-grid frequencies, unknown noise power, telescope response or physical origin. A mystery's simulated case label is separate from any physical attribution. The local browser preview is a 20-per-SNR and 100-control teaching run, not the full study.

WO-006 browser evidence is in `artifacts/wo-006-*.png`. Edge checks cover desktop, 390 px, equivalent 200% reflow, reduced motion, keyboard choice activation, acquisition, replay, mystery cases, worker cancellation, measured grid and decoded 1600 × 1000 PNG. Firefox was visually checked at 1366 × 768. Manual screen-reader operation and true browser zoom remain unverified. On this Windows machine the full study completed in about 21 seconds; the 800-row browser preview remained responsive to a 20 ms heartbeat. These timings are machine-specific.

For the planned DEV exercise, the extension path is in `src/main.ts` and prefix invariant tests are in `tests/plots.test.ts` and `tests/signal.test.ts`. This WO-006 tree is the finished reference candidate. No exercise tag or staged failure has been created; those editorial artifacts need explicit preparation and verification before publication.

The observatory panorama in `assets/observatory.png` is AI-generated scenery approved for this application. The four images in `design/` are AI-generated art direction and are not shipped as measured plots. Codex assisted with implementation, tests, visual refinement and this handoff under the owner's work orders. The owner retains release and licence decisions; no publication or deployment has been performed.
