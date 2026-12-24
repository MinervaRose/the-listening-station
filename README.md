# The Listening Station

**MinervaRose Codex Labs · Mission 02**

*Is Anybody Out There? Hunting for Patterns in Cosmic Noise with Codex*

What if a signal were hiding in what appears to be random noise? What would happen if we listened for just a little longer?

The Listening Station is an interactive, SETI-inspired laboratory for exploring a simple scientific question with OpenAI Codex. Generate synthetic observations, extend a recording, investigate a suspicious frequency and decide whether the evidence warrants a follow-up. Every plotted measurement comes from the numerical engine.

![The Listening Station showing a candidate at 320 Hz, its observation history, cumulative spectrum and waveform](artifacts/wo-006-candidate-desktop.png)

The experiment uses simulated measurements only. The application does not receive live radio telescope data or play audio. Here, listening means collecting additional numerical samples of the same simulated observation.

## Enter the laboratory

The instrument runs locally in a browser. No backend, paid API, account, GPU or external runtime service is required. Access to Codex is needed only if you wish to follow the AI-assisted development exercise.

The project was verified with **Node.js 24.24.0 and npm 11.21.3** on Windows. Clone or download the repository, open a terminal in its root and run:

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) while the server is running. Use the actual address printed by the server if the port changes.

For development, use `npm run dev`. In Windows PowerShell, use `npm.cmd` in place of `npm` where necessary. The locked install, type checking and production build were verified on Windows.

<details>
<summary>Alternative local server (verified manually on Windows)</summary>

If Vite exits unexpectedly, serve the already-built application with Python 3. This worked during the author's hands-on acceptance test in UCRT64.

```bash
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/) and keep the terminal open. Stop the server with Ctrl+C when finished.
</details>

## Your first observation

1. Choose **Curated demo** to start with a labelled, reproducible example.
2. Select **Listen Longer** to extend the existing recording from 1 to 2, 4 and 8 seconds.
3. Select **Analyse Signal**. Does the strongest spectral peak exceed the detection threshold?
4. Continue acquiring samples and compare the results.
5. Reveal the ground truth and see whether the winning frequency matches the injected tone.

Then try a random observation, change the signal and noise settings, or investigate a blind **Mystery Observation**. The simulated case remains hidden until you reveal it. Decide whether you would recommend a follow-up, and remember that a quiet result can still conceal a weak tone.

A detected candidate is a threshold crossing under our simulation. The same kind of spectral feature may arise from an ordinary transmitter or a chance fluctuation. Its physical origin remains unknown.

### Take home your observation

Export a 1600 × 1000 PNG card containing the measured history, cumulative spectrum, detector result, settings or blind case identifier and replay code. Use the replay code to reproduce the observation.

![Exported observation card with measured charts, detection result and replay metadata](artifacts/final-lab-card.png)

## The research question

**How does observation duration affect the probability of detecting a weak stationary narrowband signal in white Gaussian noise at different signal-to-noise ratios?**

The generator combines a stationary integer-Hz sinusoid with Gaussian noise. We analyse the accumulated record using an FFT and a duration-specific threshold calibrated to a nominal **1% false-alarm probability per fixed-duration observation**. A separate scorer checks whether a triggering peak matches the known injected frequency.

The **Try repeated observations** section runs a quick experiment with 20 records per SNR and 100 noise-only controls. Inspect the recovery heatmap, hover or focus on a cell to examine its uncertainty, and download the CSV and configuration.

![Quick preview heatmap of recovery by SNR and duration, with separate noise-only trigger rates](artifacts/wo-006-preview-desktop.png)

The interactive preview is deliberately small. The larger frozen study below uses a separate seed namespace and more trials.

### Full study results

The study used five SNR conditions, 200 independent records per condition and 2,000 noise-only records. Each eight-second record supplied four nested durations, for 3,000 records and 12,000 evaluated rows.

| Injected SNR | 1 s | 2 s | 4 s | 8 s |
|---|---:|---:|---:|---:|
| −30 dB | 0% | 0.5% | 0.5% | 3% |
| −25 dB | 0% | 1.5% | 13.5% | 58% |
| **−20 dB** | **7.5%** | **44.5%** | **95%** | **100%** |
| −15 dB | 88.5% | 100% | 100% | 100% |
| −10 dB | 100% | 100% | 100% | 100% |

At −20 dB, correct recovery increased from 15/200 to 200/200. The observed 100% recovery at eight seconds has a 95% Wilson interval of approximately 98.1–100%. This result describes the simulated sample and does not guarantee perfect future detection. At −30 dB, most signals remained undetected even after eight seconds.

Noise-only triggers were 23, 15, 15 and 13 of 2,000 at 1, 2, 4 and 8 seconds, respectively. All four 95% Wilson intervals contain the nominal 1% target. The prefixes from each record are correlated, and each duration has its own false-alarm calibration. The saved summary includes interval estimates and paired gain/loss counts.

### Reproduce the study

**Research publication:** Palis, S. (2026). *Listening Longer: A Reproducible Computational Study of Narrowband Signal Detectability in Gaussian Noise*. Zenodo. [https://doi.org/10.5281/zenodo.25615846](https://doi.org/10.5281/zenodo.25615846)

- [Frozen manifest](artifacts/study/manifest.json) — seed, runtime, configuration and engine revision.
- [Trial results (CSV)](artifacts/study/rows.csv) — all 12,000 rows.
- [Study summary](artifacts/study/summary.json) — recovery rates, control rates, intervals and paired comparisons.
- [Scientific specification](docs/01_SCIENTIFIC_SPECIFICATION.md) — experiment and mathematical assumptions.

The recorded scientific-engine revision is `02ca076892bfcf22b9ec45a79fe2e075f3c0ae37`. No study setting was adjusted after inspecting the outcomes.

```bash
npm test
npm run typecheck
node scripts/verify-study.mjs
```

The verification script reconstructs summary counts, intervals and paired comparisons from the CSV and replays 72 selected decisions. To regenerate from the manifest, run:

```bash
npm run experiment -- replay artifacts/study/manifest.json
```

The replay writes to `artifacts/replay/`. The command `npm run experiment -- full` starts a new complete study. On the tested Windows machine, the full study took approximately 21 seconds. Timings depend on hardware and runtime.

## Building with Codex

The Listening Station was developed from an empty project through six bounded work orders, each followed by review. The aim was to learn how to transform a scientific question into a testable computational experiment with Codex.

| Work order | Milestone |
|---|---|
| 001 | Deterministic signal generation and reference tests |
| 002 | Spectral detection and reproducible trials |
| 003 | Responsive observation console |
| 004 | Interactive measurements and Listen Longer |
| 005 | Mystery observations, trial heatmap and PNG export |
| 006 | Integration, visual refinement and full study |

A subsequent manual acceptance test revealed an export defect on the author's machine. A focused correction fixed plot clipping and replay wrapping and added acquisition-driven animation.

Explore the [project bible](docs/00_PROJECT_BIBLE.md), [technical specification](docs/04_TECHNICAL_SPECIFICATION.md), [work orders](work-orders/) and [development progress](PROGRESS.md). These files define the scope, acceptance criteria and development history.

## Limitations and validation

The experiment assumes stationary, bin-aligned tones, additive white Gaussian noise and a known receiver noise scale. It does not model coloured noise, frequency drift, off-grid signals, unknown noise power or physical telescope response. The study is a reproducible educational exploration of established signal-processing principles.

The final automated suite passed 19 tests. The production build and study-verification checks passed. Browser checks covered Edge, responsive layouts, keyboard interactions, reduced motion, replay, mystery cases, cancellation and exports across several viewport and device-pixel-ratio combinations. Firefox received a visual check and the author manually explored the finished application using the Python server. True browser zoom and manual screen-reader operation remain unverified. An automated Python-server check stalled on panorama transfer, although the manual experience succeeded. Browser and Node preview detection decisions agreed, with minor last-digit numerical differences in some power values.

## Licensing

- Software and code examples — [MIT](LICENSE).
- Documentation, research data and eligible visual
  materials — [CC BY 4.0](LICENSE-DOCS.md).

If you use or build upon this project, please cite
[CITATION.cff](CITATION.cff).

## Credits and citation

Created by **Sabrina Palis (MinervaRose)** as part of MinervaRose Codex Labs.

Codex assisted with implementation, automated tests, visual refinement and development documentation under the author's work orders. The author defined and reviewed the project's direction, evaluated the results and performed hands-on acceptance testing.

The observatory panorama and design reference images are AI-generated illustrations. All scientific plots and exported measurements are computed from the synthetic observation data.

Citation metadata and archival links will be provided with the research release.

