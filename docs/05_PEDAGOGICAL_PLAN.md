# 05 / Teaching plan

MinervaRose Codex Labs • Mission 02

**Is Anybody Out There? Hunting for Patterns in Cosmic Noise with Codex**

The reader learns to turn a question into a bounded Codex task and test whether the resulting software honours it. Space supplies the mystery. The transferable skill is choosing a check that could expose a convincing mistake.

## The reader's journey

Open with a real screenshot of the finished instrument. Invite a prediction before introducing equations. Assume basic terminal familiarity. Explain a frequency bin as one position on the frequency scale and a threshold as the decision line. Introduce terms only when needed.

| DEV section | Reader action | Approximate words |
|---|---|---|
| Mission briefing | Predict whether a longer recording helps | 150 |
| Begin with an empty folder | Ask Codex for a seeded observation and a test | 350 |
| Make a prediction | Inspect the waveform and compare it with a spectrum | 300 |
| Build Listen Longer | Define the invariant and run the guided exercise | 550 |
| Investigate a mystery | Make a decision before reveal | 300 |
| Check the pattern | Read one heatmap cell and the noise controls | 250 |
| Take it further | Export a card and change one variable | 150 |

Aim for 1,800–2,500 words. Keep detailed calibration and intervals in the repository. Use a warm first-person voice, real observations and precise claims. Allow room for surprise when a prediction fails.

## Make the build achievable

Develop the full application in six reviewed orders. Give readers a shorter path. Start with a small independent experiment in an empty folder. Then open the companion project in a separate directory at a tested exercise tag with the instrument ready and the extension function deliberately unfinished. Keep the reader's initial work intact. Offer the finished release as a reference and an immediate exploration path. Verify both tags before publishing. Explain exactly which parts readers build and which the repository supplies.

## Guided Codex exercise

A possible first prompt for the small experiment follows.

> In this empty folder, generate one second of a seeded sinusoid plus Gaussian noise in JavaScript. Use 1,024 samples per second and a 128 Hz tone. Add a repeatability test and a noise-free reference check. Tell me how to run both before adding any interface.

For the companion exercise, start with a prediction. If the first second changes when we ask for another, what have we actually measured?

> Inspect the observation state and existing tests. Identify where duration changes. Write one failing test proving that extending from one to two seconds must preserve the first 1,024 samples exactly. Show me the failure before changing the implementation.

> Implement the smallest change that passes the test. Verify all four durations against an uninterrupted recording with the same seed. Leave the detector and plot styling unchanged. Report the checks you ran.

A passing prefix test alone could accept a repeated copy of the first second. Comparing with the uninterrupted record catches that mistake. Ask the reader to inspect the diff and run the test themselves. Preserve authentic failures encountered during development. Identify any staged exercise explicitly.

## Evidence of learning

The reader can explain why a line might be easier to detect in the accumulated spectrum, why a single longer observation can still disappoint and why interference can trigger a real detection. They can share a synthetic card with one sentence about what evidence remains missing.

## Editorial checks

Rehearse from a clean folder and record tested commands, setup time and any access requirements separately for Codex and the local app. Use actual screenshots with alt text, two or three short prompts and one annotated result. Link the optional methods note. Credit AI assistance accurately. Never promise that a prompt produces identical code, that a session costs a fixed number of credits or that a detection establishes extraterrestrial intelligence.
