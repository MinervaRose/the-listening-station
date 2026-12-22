# WO-002 — Blind detection and reproducible trials

**Read:** AGENTS.md, docs/01 (Search without the answer, Repeat and compare, Independent checks), docs/04 (responsibilities, experiments, WO-002 checks), docs/03 (History and Spectrum only).

**Requires:** Accepted WO-001.

## Implement

- Add a small tested FFT dependency or implementation. Calculate the protocol's cumulative spectrum, duration-specific threshold and peak decision. Keep truth outside analysis; score the frozen decision separately.
- Add spectrogram frame calculation per visual specification. Keep linear values for analysis and dB conversion for display.
- Build a reusable batch runner and local CLI with preview and full configurations. Produce manifest, trial rows, Wilson intervals, control rates and paired changes from saved rows. Exclude demo and challenge seeds.
- Run the preview only. Preserve its output as a labelled validation artefact.

## Accept

- Verify FFT against direct sums, 128 Hz fixture at 1 and 2 s, frame normalisation, searched-bin bounds and all four threshold inversions. Equality does not trigger; ties select lower frequency.
- Wrong-bin triggers are not recoveries; changing hidden labels does not change analysis. Detector sees only the copied visible samples.
- Preview has 800 rows across 200 unique records, including controls. Same manifest reproduces results. Test interval and paired-change calculations against small hand-calculated cases.
- Report actual results and deviations from the target without adjusting the study protocol to fit them.

**Exclude:** UI and full study execution.

**Stop:** Report per AGENTS.md. Await review.
