# The Listening Station

WO-001 provides the local deterministic signal engine. The instrument, detector and experiments belong to later work orders.

## Setup

Use Node.js **24.24.0** and npm **11.21.3** (the versions used for WO-001). On Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

`npm.cmd run dev` starts the local Vite shell. `npm.cmd run preview` serves a local production build. The only direct dependencies are pinned development tools: TypeScript for type checking, Vite for the browser build, and Vitest for tests. The numerical engine has no runtime package dependency.

## Replay policy

`signal-v1` hashes the UTF-8 bytes of the JSON tuple `[engineVersion, namespace, masterSeed, condition, trialIndex, streamLabel]` with 32-bit FNV-1a. Each hash seeds Mulberry32. Noise uses Box–Muller pairs with the cosine value first, sine value second, and redraws a zero first uniform. Phase and frequency use separate labelled streams. The `demo`, `lab`, `challenge`, `preview` and `study` namespaces isolate uses; editable amplitude and frequency do not enter the lab noise seed. Tests freeze the first eight samples for the reference tuple. Exact replay targets the pinned runtime; other runtimes should be checked for floating-point differences.
