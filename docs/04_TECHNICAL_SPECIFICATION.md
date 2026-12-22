# 04 / Technical specification

Mission 02 · Proposed architecture v0.1

**One numerical engine** shared by the interactive instrument, the browser worker and a local batch runner. Use TypeScript, a minimal Vite build, native HTML controls, Canvas 2D and a tested radix-2 FFT implementation. Prefer a small permissively licensed FFT dependency after checking its scaling and licence. Pin the toolchain and lock dependencies. No backend, second Python engine, GPU, external fonts or runtime network requests.

## Responsibilities

| Boundary | Input → output |
|---|---|
| Generator | Versioned settings and seed → immutable samples and separate truth |
| Detector | Visible samples, sampling rate, band, σ and α → peak, frequency, threshold and decision |
| Scorer | Frozen decision and truth → recovery, miss, wrong bin or control outcome |
| View | Visible samples and public state → plots, accessible summaries and export |
| Batch runner | Manifest → trial rows, control metrics and summaries |

These are responsibilities, not a required directory tree. Keep the detector independent of the simulator. Pass only a copied visible prefix to analysis so the backing buffer cannot expose future values. The scorer alone joins truth to outcomes. The reveal view receives truth only on request.

## Replay contract

Use Float64 calculations. Proposed random policy is a documented, pinned seeded generator such as Alea, with Box–Muller normal sampling and explicit handling of zero uniforms. Freeze the exact algorithm and first reference sequence in WO-001. Derive separate labelled streams for noise, phase, frequency and mystery selection from a canonical tuple of version, experiment namespace, master seed, condition and trial index. Use separate demo, lab, challenge, preview and study namespaces. Proposed study master seed 220226. Lab noise streams exclude editable amplitude and frequency. No clock-based randomness after seed selection.

Store the full configuration with an ordinary replay code. For blind cases use a versioned random case seed that deterministically regenerates hidden settings, plus duration. No external lookup. Exact replay applies to the pinned runtime. Check other runtimes within documented numerical tolerances. Report near-threshold differences.

## Experiments and cost

Use a worker for batches, report progress at bounded intervals and support cancellation. Keep one record at a time, cache its four outcomes and release its arrays. Reuse computed frames. Cap canvas resolution on high-density screens. Measure responsiveness on modest hardware before claiming performance.

The manifest records protocol and engine versions, commit, runtime, random algorithm, seed, trial counts, band, sample rate, SNR list, durations, normalisation and α. Each CSV row includes record ID, condition, trial, duration, seed reference, injected Hz if any, peak Hz, linear power, threshold, trigger and recovery where applicable. Use empty fields for inapplicable values. Include units in headers. Derive summaries from saved rows.

## Acceptance checks

- **WO-001** • Same seed reproduces samples. Prefixes agree exactly. Changing amplitude preserves the noise stream. Check the sine fixture and silence.
- **WO-002** • Compare FFT with direct sums on small arrays, using an initial absolute tolerance of 1e−9. Verify all four thresholds, wrong-bin handling, controls, paired counts and a small replay. Changing hidden labels cannot change detection.
- **WO-003** • Check 1366 × 768 and 390 px layouts, keyboard operation and independent loading with external networking disabled after build.
- **WO-004** • Exercise pause, resume, skip and extension. Check peak coordinates and historical frame values against numerical output. Never reuse stale results.
- **WO-005** • Run all mystery types, cancellation, preview totals of 800 rows, CSV regeneration and a decoded 1600 × 1000 PNG. Check hidden fields.
- **WO-006** • Clean install, automated tests, production build and local preview. Check Firefox and a Chromium browser where available. Replay one exported observation. For a reported full study verify 12,000 rows, 3,000 unique records and matching regenerated summaries.

Provide tested npm scripts for dev, test, build, preview and experiment. Document the actual Node version and Windows-compatible commands at release. No scripts or performance results are supplied in this planning pack.
