# 02 / Product specification

Mission 02 · Interaction contract v0.1

**First impression.** Open directly on a populated one-second synthetic observation. A short invitation sits beside the primary action. “Can you find a signal? Listen for another second.” No introductory modal. Show the observation ID, elapsed time and synthetic badge throughout.

## A single investigation

| Action | Visible response | Invariant |
|---|---|---|
| New Observation | Start at 1 s with a new seed and current lab settings | Clear analysis, answer and reveal |
| Listen Longer | Extend 1 → 2 → 4 → 8 s, showing only newly collected history | Preserve all prior samples and the observation ID |
| Analyse Signal | Show strongest frequency, peak, threshold and candidate status | Analyse only the visible duration |
| Reveal Ground Truth | Overlay the injected frequency when present and explain the comparison | Preserve the original decision |
| Mystery Observation | Start a blind case with a neutral ID | Conceal settings that disclose the case |
| Export Observation | Save the current analysed state as a PNG | Match the displayed values and disclosure level |

Pause and resume an extension. Disable conflicting actions while acquiring. Use “Finish interval” for an immediate jump to the same endpoint. During acquisition label the previous result with its duration. At completion clear stale results and invite analysis again. At 8 s show “Full recording collected”. After reveal, allow further exploration marked “Truth visible”. New Observation restores a fresh state.

## Controls and replay

Expose signal amplitude, noise standard deviation and frequency in a compact lab drawer. Proposed ranges A = 0–1, σ = 0.1–2 and integer frequency 64–448 Hz. Show the derived SNR or “Signal off”. Give direct dB presets using [01](01_SCIENTIFIC_SPECIFICATION.md). Keep values consistent when changing either control. Explain out-of-range combinations without silently clipping.

Apply edits as a fresh 1 s observation with the same noise seed and a new configuration ID. Cancel leaves the old view intact. A replay field restores a versioned configuration and duration. Provide a labelled curated demo and a separate random option. Select the demo only after validation, recording its seed.

## Blind challenge

Ask “Would you recommend a follow-up?” Offer Yes, No and Unsure. Record the choice before reveal and allow a skip. Explain what evidence supports each decision. Never grade an origin guess.

| Hidden case | Reveal lesson |
|---|---|
| Noise alone | A threshold crossing can occur by chance |
| Weak stationary tone | A miss can coexist with a real injection |
| Simulated local transmitter | A genuine line can have an ordinary source |

Use overlapping frequencies and strengths for both tone cases. Two identical measurements may carry different simulated origin labels. The data alone cannot distinguish them. Keep labels out of tooltips, filenames, accessible text and exports until reveal. Local mystery mode is an educational blind exercise, with no promise of secrecy against source inspection.

## From one record to many

Place “Try repeated observations” below the main instrument. Run the quick experiment on demand with progress and cancel. Show duration rows and SNR columns, percentages, denominators, intervals on focus and a separate noise-only row or table. Explain the difference between recovery and triggering. Label preview and full results distinctly. Offer CSV plus configuration. Never present an interrupted grid as complete.

## Recovery and review

Invalid replay codes leave the current record intact. A failed export offers retry. Cancelling a batch restores the previous complete grid. Keyboard users can reach every control, read the peak and compare all cells. Verify each transition above, especially extension after reveal, new mystery after a lab session and replay after export.
