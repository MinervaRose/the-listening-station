# The Listening Station
## MinervaRose Codex Labs • Mission 02

**Is Anybody Out There? Hunting for Patterns in Cosmic Noise with Codex**

Sabrina Palis / MinervaRose · Foundations v0.1 · 22 December 2026

**If we listen for longer, can we detect something previously hidden in noise?**

A reader starts with an empty project and learns to direct Codex through a small, testable scientific experiment. Within the first interaction they can extend a recording and see how a measurement changes. By the end they can challenge the detector, reproduce an observation and explain the limits of their conclusion.

## What we are making

One local browser instrument for curious teenagers and adults. A first encounter should require no signal-processing vocabulary. Readers who want the mathematics can follow the same experiment into the source. Keep all interface and publication copy in English.

The central interaction is **Listen Longer**. Collect more of the same simulated measurement. Compare a scrolling history with a spectrum calculated from everything collected so far. Make a prediction, inspect a candidate, then reveal what the simulator generated.

The shareable result is an observation card carrying the reader's own measurements and enough information to replay them. A compact heatmap takes readers from a single memorable case to repeated trials.

## Decisions and boundaries

| Settled direction | Proposed details for review |
|---|---|
| Stationary sinusoid in white Gaussian noise, four durations, controlled false alarms | Sampling rate, frequency band, grid, trial counts and calibration in [01](01_SCIENTIFIC_SPECIFICATION.md) |
| One instrument, three mystery types, honest reveal and export | Control behaviour in [02](02_PRODUCT_SPECIFICATION.md) |
| Midnight purple, lavender, rose and champagne gold | Composition and visual review in [03](03_VISUAL_DESIGN_SYSTEM.md) |
| Runs locally on modest hardware | Single browser engine and test strategy in [04](04_TECHNICAL_SPECIFICATION.md) |
| Codex is the skill being taught | Guided exercise in [05](05_PEDAGOGICAL_PLAN.md) |

Keep drift searches, neural networks, telescope files, live feeds, accounts, sound, leaderboards and hosted infrastructure outside this release. The simulated noise is a simplified background model. A detected line says nothing conclusive about its source.

## Release test

A newcomer can reproduce a case, demonstrate that earlier samples survive extension, explain one false alarm or miss and export a legible card. A second person can regenerate the results from a clean checkout. The public tutorial stays short enough for one sitting.

## Publication path

GitHub carries runnable source, illustrated README, tested commands, limitations and attribution. DEV teaches the workflow. Consider Zenodo only after independent replay of the versioned experiment, with configuration, trial rows, figures and a short methods note. Describe a teaching replication of established principles. Record the author's role and actual AI assistance. Confirm code, documentation and artwork licences separately before release. Leave DOI and results blank until issued or measured.
