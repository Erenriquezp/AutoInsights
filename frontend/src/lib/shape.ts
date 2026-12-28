// Small geometry for the drawings. Pure functions, unit-tested in shape.test.ts.

/** The viewBox of the smallest square around a path made of "M x,y", "l dx,dy" and "z". */
export function squareAround(d: string): string {
  let [x, y] = [0, 0];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, command, a, b] of d.matchAll(/([Ml])(-?[\d.]+),(-?[\d.]+)/g)) {
    [x, y] = command === 'M' ? [Number(a), Number(b)] : [x + Number(a), y + Number(b)];
    xs.push(x);
    ys.push(y);
  }
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const side = Math.max(right - left, bottom - top);
  return [(left + right - side) / 2, (top + bottom - side) / 2, side, side].map((n) => +n.toFixed(1)).join(' ');
}

/** A distance as the wheels of an odometer show it: six digits, zeros in front. */
export function odometerDigits(miles: number): string[] {
  return [...String(Math.round(miles)).padStart(6, '0')];
}
