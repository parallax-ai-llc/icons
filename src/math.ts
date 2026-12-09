/**
 * Deterministic math for drawing.
 *
 * The built-in `Math.sin`, `Math.cos`, `Math.tan`, `Math.atan2`, `Math.acos`,
 * `Math.asin` and `Math.hypot` are only "implementation-approximated" by the
 * JavaScript spec. Node and Chrome were measured to differ in the last bit for
 * the same input. The drawings cut outlines at thresholds and count samples
 * with `Math.ceil`, which turns that last bit into a different path. A page
 * rendered on the server then fails to hydrate in the browser.
 *
 * These versions use only `+ - * /`, `Math.sqrt`, `Math.round` and
 * `Math.abs`. IEEE 754 requires those to give the correctly rounded result,
 * so every engine returns the same bits. Accuracy is within a few units in the
 * last place, far below anything a 24px grid can show.
 */

const PI = Math.PI;
const HALF_PI = PI / 2;
const TWO_PI = PI * 2;

/** sin on [-pi/2, pi/2] by its Taylor series. The 23rd-degree term is below 1e-17. */
function sinCore(x: number): number {
  const x2 = x * x;
  let term = x;
  let sum = x;
  for (let n = 1; n <= 11; n++) {
    term *= -x2 / ((2 * n) * (2 * n + 1));
    sum += term;
  }
  return sum;
}

export function dsin(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  let r = x - TWO_PI * Math.round(x / TWO_PI);
  if (r > HALF_PI) r = PI - r;
  else if (r < -HALF_PI) r = -PI - r;
  return sinCore(r);
}

export function dcos(x: number): number {
  return dsin(x + HALF_PI);
}

export function dtan(x: number): number {
  return dsin(x) / dcos(x);
}

/** atan on [-1, 1]: two half-angle steps bring |x| under 0.25, then the series. */
function atanCore(x: number): number {
  let y = x;
  for (let k = 0; k < 2; k++) y = y / (1 + Math.sqrt(1 + y * y));
  const y2 = y * y;
  let term = y;
  let sum = y;
  for (let n = 1; n <= 14; n++) {
    term *= -y2;
    sum += term / (2 * n + 1);
  }
  return sum * 4;
}

export function datan(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x > 1) return HALF_PI - atanCore(1 / x);
  if (x < -1) return -HALF_PI - atanCore(1 / x);
  return atanCore(x);
}

export function datan2(y: number, x: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x === 0) {
    if (y > 0) return HALF_PI;
    if (y < 0) return -HALF_PI;
    return Object.is(x, -0) ? (Object.is(y, -0) ? -PI : PI) : y;
  }
  const a = datan(y / x);
  if (x > 0) return a;
  return y < 0 || Object.is(y, -0) ? a - PI : a + PI;
}

export function dasin(x: number): number {
  return datan2(x, Math.sqrt(Math.max(0, 1 - x * x)));
}

export function dacos(x: number): number {
  return datan2(Math.sqrt(Math.max(0, 1 - x * x)), x);
}

/** Length of a vector: the square root of the sum of squares (Math.hypot may differ by a bit). */
export function dhypot(...v: number[]): number {
  let s = 0;
  for (const n of v) s += n * n;
  return Math.sqrt(s);
}
