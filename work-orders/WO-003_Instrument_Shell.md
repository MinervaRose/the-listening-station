# WO-003 — Cinematic instrument shell

**Read:** AGENTS.md, docs/02 (single investigation, controls), docs/03 (all), docs/04 (architecture, WO-003 checks). Inspect design/01-console.png and assets/observatory.png only.

**Requires:** Accepted WO-002.

## Implement

- Add minimal Vite application and shared layout. Reproduce the approved visual identity with the actual panorama, live heading, orbital emblem, fine chamfered frames, rose action and segmented semicircular timer.
- Establish responsive plot containers, accessible control components, settings drawer and clear status hierarchy. Use native HTML and CSS, with SVG for timer and emblem. Keep one consistent instrument.
- Load the initial one-second settings and observation from the existing engine. Plot containers may show explicit pending states; do not draw fictitious measurements. Controls pending WO-004 remain disabled and labelled.
- Keep generated mock-ups out of the bundle. Serve assets locally.

## Accept

- Inspect the running app at 1366 × 768 and 390 px. Verify primary action placement, correct panorama crop, readability, sufficient contrast, visible focus, no duplicate branding and no horizontal page overflow.
- Check 200% zoom, keyboard order, reduced motion and local production preview with external network disabled.
- Save one desktop and mobile screenshot for review. Where visual testing is unavailable, state the gap explicitly.
- Build and relevant tests pass.

**Exclude:** Plot drawing, acquisition logic, mystery and export.

**Stop:** Report per AGENTS.md and show the visual evidence. Await review.
