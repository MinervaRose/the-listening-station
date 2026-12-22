# WO-005 — Mystery challenge, repeated trials and export

**Read:** AGENTS.md, docs/02 (blind challenge, repeated observations, recovery), docs/03 (card and handoff), docs/04 (replay, experiments, WO-005 checks), docs/01 (Repeat and compare). Inspect design/02-mystery.png and design/04-card.png.

**Requires:** Accepted WO-004.

## Implement

- Add three seeded mystery types. Hide case settings and truth from all public views until reveal. Capture Yes, No or Unsure before debrief, with skip available. Make clear that identical measurements can have different simulated origins.
- Add on-demand quick trial grid using the existing batch runner in a worker. Show progress, cancellation, counts, intervals, separate controls and preview label. Export CSV and manifest.
- Generate a 1600 × 1000 PNG card from the current analysed state using shared measurement values and panorama. Preserve the blind disclosure level and replay code. Include the synthetic badge and credit.

## Accept

- Test each mystery type and user choice, including skip, reveal, restart and blind export. No hidden settings in accessible text, filenames or visible metadata. Opaque replay restores the same blind case.
- Preview contains 800 rows; grid agrees with exported rows. Cancelling restores the previous complete grid.
- Decode the PNG, check the exact dimensions and inspect it at half size. Verify full 8 s history, scales, replay, correct decision and no fabricated results.
- Check keyboard access and actual screenshots. Keep UI responsive during a batch.

**Exclude:** Full study, new detectors, accounts and hosting.

**Stop:** Report per AGENTS.md. Await review.
