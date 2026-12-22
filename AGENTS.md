# The Listening Station • Codex instructions

MinervaRose Codex Labs / Mission 02 / Foundations v0.1

This pack describes a new project. It authorises no implementation by itself. Follow the user's current request. For review tasks, return findings only. For implementation, take one assigned work order at a time and stop for review after reporting.

## Read only what you need

Start with the [project bible](docs/00_PROJECT_BIBLE.md) for scope. Use the relevant sections below. The six rows describe intended boundaries for future work orders.

| Order | Output | Primary documents in docs/ |
|---|---|---|
| WO-001 | Samples and deterministic tests | 01, 04 |
| WO-002 | Blind detector, calibration and reproducible trials | 01, 04 |
| WO-003 | Responsive instrument shell and controls | 02, 03, 04 |
| WO-004 | Live plots and Listen Longer | 01, 02, 03 |
| WO-005 | Mystery cases, heatmap and PNG | 01, 02, 03 |
| WO-006 | Integrated tests, visual polish and clean replay | 04, 05 and relevant acceptance checks |

Respect the latest owner decisions. The science document controls measurement, product controls behaviour, design controls appearance and technical controls implementation. Flag material conflicts before making a choice that changes the experiment. Keep unrelated work moving.

## Working agreement

- Inspect the working tree and relevant files first. Preserve user edits. Start fresh here, without importing the earlier research repository.
- Keep changes local and small. Reuse existing utilities. Avoid framework migrations, unrelated formatting, broad searches and extra reports. No remote services, telemetry, deployment or publishing.
- Use targeted tests while iterating. Reserve the full experiment for an explicit research run. Reuse verified outputs when inputs and engine version match. Run the full inexpensive suite before release.
- Keep truth, measurements and decisions separate. Never tune a result for visual impact or substitute demonstration data for measured results. Record seeds for failures.
- Use approved mock-ups when supplied. If a browser or visual reference is unavailable, state what remains unverified. Never claim a visual pass from numerical tests alone.
- Finish with changed files, checks run and outcomes, remaining limitations and one review action. Include the exact command to reproduce any failure. Do not start the next order automatically.
