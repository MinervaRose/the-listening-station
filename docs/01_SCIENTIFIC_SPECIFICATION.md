# 01 / Scientific specification

Mission 02 · Proposed protocol v0.1 · No experimental results yet

**How does observation duration affect the probability of detecting a weak stationary narrowband signal in white Gaussian noise at different signal-to-noise ratios?**

Expect higher recovery with longer observations at a fixed SNR and a common per-observation false-alarm target. Compare 8 s with 1 s at each SNR. The null for each comparison is no improvement. Report effect sizes and uncertainty. Intermediate durations illustrate the trend. A single run need not improve monotonically.

## Generate one observation

| Quantity | Working value |
|---|---|
| Sampling rate | 1,024 samples/s |
| Duration T | 1, 2, 4 or 8 s |
| Sample count N | 1,024 × T, starting at index zero |
| Frequency f | Integer Hz, 64 through 448 inclusive |
| Phase φ | Uniform on [0, 2π), once per observation |
| Background | Independent zero-mean Gaussian samples, standard deviation σ = 1 in study runs |
| Study SNR | −30, −25, −20, −15, −10 dB |

For sample n, use x[n] = A sin(2πfn/1024 + φ) + σ z[n], with standard normal z[n]. Set A = σ √(2 × 10^(SNR/10)). SNR is the ratio of mean sinusoid power A²/2 to expected total noise power σ², in decibels. Noise-only trials use A = 0. Keep background power fixed in expectation. Never rescale a realised prefix.

Generate the maximum record once and expose only its first N samples, or generate exactly equivalent chunks. Analysis receives only the exposed prefix. Integer frequencies complete whole cycles at every duration. This favourable alignment is deliberate and limits the conclusions.

## Search without the answer

Use an unnormalised forward discrete Fourier transform of the entire visible record, rectangular window, no padding. For positive bins with 64 ≤ k/T ≤ 448, calculate

    P[k] = |X[k]|² / (N σ²)

Here σ is the configured receiver noise scale, assumed known. Use linear power for decisions. Show 10 log10(P) in dB relative to expected noise-bin power, flooring only for display. Pick the largest bin, breaking exact ties toward lower frequency. There are M = 384T + 1 searched bins.

### Control false alarms

Under this specific noise model each searched power is an independent unit-mean exponential variable. The real and imaginary components are orthogonal Gaussian projections of equal variance Nσ²/2. DC and Nyquist are excluded. Therefore the probability all M powers fall below q is (1 − exp(−q))^M.

For α = 0.01 per fixed-duration observation use

    q = −ln(1 − (1 − α)^(1/M))

Use log1p and expm1 for numerical stability. Recompute q for each duration. Declare a candidate only if the maximum exceeds q. A separate scorer checks whether the winning bin equals fT. Track wrong-bin triggers separately from misses. Neither the generated frequency nor the case type enters the detector.

The 1% target covers one search. Looking at four nested prefixes creates multiple opportunities to trigger. Report each duration separately. Never label the entire session as having a 1% false-alarm probability.

## Repeat and compare

1. Freeze the engine version, configuration and seed policy before a reported run. Exclude curated examples. Use a distinct random stream per trial.
2. For each SNR draw 200 independent eight-second records with uniformly chosen integer f and random phase. Score all four prefixes of each. Separately generate 2,000 independent noise-only records, each scored at four durations. This yields 4,000 signal rows and 8,000 control rows.
3. For each cell report correct recoveries divided by 200. For each duration report control triggers divided by 2,000. Include counts and 95% Wilson intervals using z = 1.96. Treat unexpectedly large deviations from α as investigation prompts. Keep the original data.
4. Report the paired change in percentage points as 100 × (gains − losses)/200. Gains are records recovered only at 8 s of the two endpoints, losses only at 1 s. Retain both counts. Prefixes from a record are correlated. Avoid independent-sample significance claims.
5. Export the manifest and rows defined in [04](04_TECHNICAL_SPECIFICATION.md). Report changes to this plan alongside any rerun. A quick preview may use 20 records per SNR and 100 controls, clearly labelled.

## Independent checks

- A unit-amplitude, noise-free 128 Hz sine over 1 s has mean square 0.5 and magnitude 512 at bin 128. With reference σ = 1 its normalised peak is 256. At 2 s the bin index and peak power both double.
- Check threshold inversion at M = 385 and 3,073. Check values just below, equal to and above q. A wrong-bin candidate never counts as recovery.
- Compare small transforms against direct sums. Verify noise statistics on fixed seeds and expose discrepancies before interpreting results.

Interference cases teach ambiguity and stay outside the study. Unknown noise power, coloured backgrounds, off-grid frequencies, drifting sources and physical telescope response lie beyond this model.
