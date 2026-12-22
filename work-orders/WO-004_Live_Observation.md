# WO-004 — Live plots and Listen Longer

**Read:** AGENTS.md, docs/01 (generation and detector), docs/02 (single investigation, controls), docs/03 (instrument in motion, handoff). Inspect design/01-console.png and design/03-candidate.png.

**Requires:** Accepted WO-003.

## Implement

- Render the actual history, cumulative spectrum and waveform on Canvas with aligned frequency axes, labelled scales, threshold and accessible summaries. Use the existing engine and cache completed frames.
- Wire New Observation, settings, replay, Analyse Signal and Listen Longer. Implement pause, resume, finish interval and reduced-motion behaviour per product spec.
- Keep timer and scan line tied to acquired samples. Invalidate stale decisions after extension. Implement lab truth reveal with separate guides and original decision preserved.
- Select and record one real demonstration seed after testing. Keep random experiments available and disclose curated selection.

## Accept

- At each duration the data prefix matches the uninterrupted record. All earlier completed frames remain unchanged. The timer, grid and unobserved region agree with duration.
- Check plotted coordinates, powers, palette legend and peak threshold against numerical fixtures. Use a candidate and quiet observation. Verify 8 s fills the history.
- Exercise all acquisition transitions, settings, replay and reveal. Confirm no future samples or truth reach detection.
- Inspect actual screenshots and test interaction responsiveness. Record any visual discrepancy.

**Exclude:** Blind mystery, batch UI, export and full study.

**Stop:** Report per AGENTS.md with actual screenshots. Await review.
