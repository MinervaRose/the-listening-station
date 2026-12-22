# 03 / Visual design system

Mission 02 · Art direction v0.2 · Four approved interface concepts · New panorama proposed

**Make the measurement the most beautiful thing on screen.** A luminous field of fine noise occupies the centre. Above it, a restrained instrument header. Below it, a precise spectral trace. The eye should travel from the history to the strongest peak and finally to Listen Longer.

## Composition

At 1366 × 768 aim for 16 px console margins, a full-width 144–162 px panoramic header, a fluid plot column and a 370 px controls column with a 16 px gap. Let the spectrogram occupy roughly half the plot stack. Align the spectrum directly underneath on the same frequency axis. Use a shallow waveform strip with its own time axis. Keep the primary action and current result visible without scrolling. Put repeated trials below the fold.

At narrow widths move the primary action immediately above the plots. Stack secondary controls in a disclosure. Thin tick labels before sacrificing axis titles. At 390 px check that controls, units and status remain readable. At 200% zoom allow vertical scrolling. Avoid glass overlays, dashboard tile grids, stars or decorative noise inside plots, flowers and vintage ornament.

## Colour and type

| Token | Value | Use |
|---|---|---|
| Midnight | #0B0B20 | Canvas background |
| Deep violet | #211B40 | Instrument surface |
| Lavender | #B8A4FF | Waveform and focus outline |
| Rose | #F18BB5 | Primary action and dashed truth overlay |
| Champagne | #F3D69A | Candidate marker and solid caret |
| Pearl | #F5F3FC | Text, spectrum and key values |

Use midnight text on filled accent buttons. Prefer system sans with tabular digits, a local monospace face for coordinates, 24–30 px title, 16 px body and 13–14 px chart labels. Verify contrast of actual combinations. Aim for 4.5:1 for ordinary text and 3:1 for important graphical boundaries. Pair colour with shape and words.

## The instrument in motion

- **History.** Frequency increases left to right, elapsed time downward. Reserve eight seconds of vertical space with unobserved rows clearly empty. Use 256-sample periodic Hann frames, 64-sample hop and complete frames only. For each frame divide squared Fourier magnitude by σ² times the sum of squared window weights. Map −20 to +12 dB to a fixed sequential scale from midnight through violet and rose to pale gold. Include a labelled legend and mark display clipping. Render measured values only.
- **Spectrum.** Show the cumulative rectangular-window spectrum defined in [01](01_SCIENTIFIC_SPECIFICATION.md). Label the threshold with a dashed horizontal rule. Preserve narrow peaks when reducing to screen pixels by taking the maximum per column. Exact values remain available on focus. A gold caret identifies a crossing. After reveal, add the rose frequency guide with a separate label even when both coincide.
- **Waveform.** Show amplitude versus seconds. Use min/max envelopes at low resolution. Keep the scale stable through extension and communicate any overflow.
- **Motion.** Reveal new rows as samples become available. No artificially brightening line, smooth random animation or looping sweep. Longer collection can sharpen the cumulative peak even when the history remains visually noisy. Reduced motion goes directly to the endpoint.

## Observation card

Proposed 1600 × 1000 PNG. Use a 64 px inset, title and synthetic badge, aligned history and spectrum, duration, detector result, units, replay code, engine version and discreet MinervaRose Codex Labs credit. Include settings after reveal. Blind exports omit revealing parameters and use an opaque case code. No interactive controls. Verify the PNG independently at half size.

## Visual review before release

Use the references below for appearance. The scientific and product specifications determine values and behaviour. Use measured charts or clearly identified schematic placeholders. Review actual screenshots against approved references at desktop and mobile sizes. Check overlapping labels, quiet states, keyboard focus, motion settings and export fidelity. Keep AI-generated cover art separate from scientific figures. Place “AI-generated image” discreetly at bottom right on that cover.

## Codex visual handoff

For each task inspect only the relevant reference. The four images in design/ are AI-generated art direction. Do not ship them in the browser bundle or extract plots from them. The [panorama](../assets/observatory.png) is the only generated scenery asset for the application. Record this provenance in the release credits.

| Reference | Preserve | Correct in implementation |
|---|---|---|
| [Console](../design/01-console.png) | Orbit emblem, cinematic horizon, instrument frames, timer and dominant rose action | Show series name once. Open at 1 s. Include slider values, frequency control, time ticks, dB legend and New Observation. |
| [Mystery](../design/02-mystery.png) | Three equally weighted choices and a skip action | Preserve neutral ID and axes. Before analysis show “Awaiting analysis”. Keep settings hidden until reveal. |
| [Candidate](../design/03-candidate.png) | Champagne result, aligned peak marker, “Origin unknown” | Use actual power, frequency and threshold. Omit guessed bandwidth and qualitative strength. Apply the fixed scale above. |
| [Export](../design/04-card.png) | Wide print composition, results column and replay footer | Fill the full history for 8 s. Show measured axes and replace every example value. Distinguish candidate from verified recovery. |

### Build one shared instrument

- Draw the orbit and waveform as a small decorative inline SVG. Keep heading, series credit and Synthetic badge as accessible live text. Reuse the same landscape on every screen and card. Darken the title side with a midnight scrim. Keep stars behind the header only.
- Use fine lavender strokes, clipped 10 px corners and short gold corner accents. Keep focus rings outside clipping. Limit glow to the primary button and timer. Reserve a single short pulse for a new crossing. Disable it for reduced motion.
- Use 32 segments on the semicircle. At 1, 2, 4 and 8 seconds illuminate 4, 8, 16 and 32 segments. Give the timer a text equivalent. Its fill measures elapsed samples and conveys no confidence score.
- Share plot bounds and the 64–448 Hz scale. Reserve matching gutters on both charts. A 320 Hz example lands exactly two thirds across. At 4 s half the history remains blank. At 8 s no future region remains. Use frame-centre times with edge cells bounded by the observed interval.
- At narrow widths preserve the heading and active control first. Collapse the gauge to a readable timer if needed. Keep reveal and export reachable by keyboard. Avoid a second navigation system.
- Verify with a quiet record, a crossing and a wrong-bin recovery check. Changing the header or theme must leave all numeric results invariant. Save actual screenshots separately from concepts when reviewing WO-006.

Start the desktop panorama at background-size cover and background-position 50% 58%. Check that all three dishes and the horizon remain visible. On narrow screens favour the right side.
