# Progress

## WO-001 — deterministic signal engine

Implemented: pinned TypeScript/Vite/Vitest setup and lockfile; validated settings; versioned, separately labelled seeded streams; Box–Muller Gaussian noise; stationary sine and SNR conversion; private eight-second Float64 record with copied 1/2/4/8-second prefixes and separately held truth. The reference noise sequence is frozen in tests.

Acceptance (22 December 2026, Node 24.24.0): `npm.cmd test` passed 6/6 tests for replay, prefix identity and isolation, sine and silence fixtures, SNR, noise statistics and invalid settings. `npm.cmd run build` passed TypeScript type checking and the Vite production build.

Outstanding: detector, UI and experiments are assigned to later work orders. Cross-runtime numerical replay has not been checked. No visual review is claimed for the placeholder Vite shell.
