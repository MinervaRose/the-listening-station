# WO-001 — Deterministic signal engine

**Read:** AGENTS.md, project bible, docs/01 (Generate one observation, Independent checks), docs/04 (architecture, replay contract, WO-001 checks).

**Goal:** Build the smallest tested scientific foundation in a fresh repository.

## Implement

- Initialise the pinned TypeScript project, local test runner and lockfile. Record Node version and reproducible setup commands.
- Implement validated settings, versioned seeded streams, Gaussian background, stationary tone and SNR conversion per the protocol. Freeze the random algorithm and a reference sequence.
- Generate an immutable 8-second record with separately held truth. Expose copied prefixes of 1, 2, 4 and 8 seconds. Keep editable signal settings independent of the lab noise stream.

## Accept

- Same configuration reproduces the reference samples. Extending preserves all previous samples exactly and matches the uninterrupted record.
- Check zero-amplitude and noise-free fixtures, mean-square of the reference sine, fixed-seed noise statistics, SNR conversion and invalid settings.
- Verify sample counts and that changing amplitude or frequency preserves the underlying noise sequence.
- Targeted tests and type checking pass. Document chosen dependencies and seed encoding briefly.

**Exclude:** FFT, UI, experiments, publication.

**Stop:** Report per AGENTS.md, including the test command. Await review.
