// Unnormalised forward radix-2 DFT. Neither input nor output is mutated.
export function fft(input: ArrayLike<number>): { real: Float64Array; imag: Float64Array } {
  const n = input.length;
  if (!Number.isSafeInteger(n) || n < 2 || (n & (n - 1)) !== 0)
    throw new RangeError('FFT length must be a power of two greater than one');
  const real = Float64Array.from(input);
  const imag = new Float64Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const angle = -2 * Math.PI / size;
    for (let start = 0; start < n; start += size) {
      for (let offset = 0; offset < half; offset++) {
        const theta = angle * offset;
        const wr = Math.cos(theta), wi = Math.sin(theta);
        const upper = start + offset, lower = upper + half;
        const tr = wr * real[lower] - wi * imag[lower];
        const ti = wr * imag[lower] + wi * real[lower];
        real[lower] = real[upper] - tr;
        imag[lower] = imag[upper] - ti;
        real[upper] += tr;
        imag[upper] += ti;
      }
    }
  }
  return { real, imag };
}
