# WO-006 — Integration, polish and reproducibility

**Read:** AGENTS.md, docs/00 (release test and publication path), docs/04 (acceptance checks), docs/05 (reader journey and evidence), docs/03 (review and handoff). Inspect the four approved references once.

**Requires:** Accepted WO-005.

## Implement and verify

- Resolve integration defects and visible deviations from the approved design. Preserve accepted scientific definitions and scope. Check focus, zoom, reduced motion, narrow layout, quiet, crossing and wrong-bin states.
- Clean install, automated tests, type check, production build and local preview. Test Firefox and Chromium where available. Replay an exported observation. Record actual performance and environment.
- Once the engine passes, run the full protocol once using the frozen manifest. Verify 12,000 rows, 3,000 unique records and summaries regenerated independently from rows. Replay selected records across conditions. Preserve original outputs and flag unexpected results.
- Document tested Windows-compatible commands, limitations, AI assistance, dependency credits and actual results in a concise release handoff. Save actual candidate, mystery, heatmap and card screenshots.
- Identify the exercise entry point and finished reference version for the DEV tutorial. A staged failure must be explicitly identified. Leave final editorial materials, licence decisions and public release to the owner.

## Accept

- Relevant acceptance checks in all specifications pass or are explicitly marked incomplete with reason.
- Full results and manifest exist with traceable provenance; no inference beyond the simulated model.
- Visual evidence matches the validated direction; no fictitious measurements or hidden labels.
- Clean-checkout steps are verified. No paid service or external runtime dependency.

**Exclude:** Publishing, pushing, release tags, DOI registration, new features.

**Stop:** Report per AGENTS.md with concise evidence and paths. Await release review.
