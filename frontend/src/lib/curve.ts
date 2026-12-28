// The two model years a price curve compares: which can be chosen, and what they say.
// Pure functions, unit-tested in curve.test.ts. Year lists are sorted, oldest first.

import type { FiveYearChange } from './types';

export interface YearPoint {
  year: number;
  price: number;
  count: number;
}

export type YearPair = [from: number, to: number];

/** Model years that every series has with at least its own minimum of listings. */
export function commonYears(series: YearPoint[][], min: number[]): number[] {
  if (series.length === 0) return [];
  const sets = series.map((points, i) => new Set(points.filter((p) => p.count >= min[i]).map((p) => p.year)));
  return [...sets[0]].filter((year) => sets.every((s) => s.has(year))).sort((a, b) => a - b);
}

/** How much less the older year asks, as a percentage of the newer one. Negative: it asks more. */
export function priceGap(older: number, newer: number): number {
  return newer > 0 ? ((newer - older) / newer) * 100 : 0;
}

/** Which words go with a gap. It follows the rounded figure, so "0 % less" is never said. */
export function gapKind(gap: number): 'less' | 'more' | 'same' {
  const shown = Math.round(gap);
  if (shown === 0) return 'same';
  return shown > 0 ? 'less' : 'more';
}

const closest = (years: number[], year: number) =>
  years.reduce((best, y) => (Math.abs(y - year) < Math.abs(best - year) ? y : best));

/** Any two numbers (a shared link, for instance) turned into two different years of the list. */
export function fitYears(years: number[], from: number, to: number): YearPair | null {
  if (years.length < 2) return null;
  const a = Number.isNaN(from) ? years[0] : closest(years, from);
  const b = Number.isNaN(to) ? years[years.length - 1] : closest(years, to);
  if (a !== b) return a < b ? [a, b] : [b, a];
  const i = years.indexOf(a);
  return i > 0 ? [years[i - 1], a] : [a, years[1]];
}

/** Move one end to the closest year on its side of the other: they never meet or cross. */
export function moveYear(years: number[], current: YearPair, which: 'from' | 'to', year: number): YearPair {
  const [from, to] = current;
  const room = years.filter((y) => (which === 'from' ? y < to : y > from));
  if (room.length === 0) return current;
  return which === 'from' ? [closest(room, year), to] : [from, closest(room, year)];
}

/** The pair a page opens with: the change it is given, or the oldest and the newest year. */
export function defaultYears(years: number[], change: Pick<FiveYearChange, 'from_year' | 'to_year'> | null): YearPair | null {
  return fitYears(years, change?.from_year ?? NaN, change?.to_year ?? NaN);
}

/** The pair a link asks for ("?from=2016&to=2021"), completed and repaired where it has to be. */
export function yearsFromUrl(
  years: number[],
  change: Pick<FiveYearChange, 'from_year' | 'to_year'> | null,
  from: string | null,
  to: string | null,
): YearPair | null {
  const start = defaultYears(years, change);
  if (!start) return null;
  const read = (text: string | null, otherwise: number) => (text && /^\d+$/.test(text) ? Number(text) : otherwise);
  return fitYears(years, read(from, start[0]), read(to, start[1]));
}

/** Room a printed name or price takes: its height, and how wide a price is. */
const LABEL_HEIGHT = 20;
const PRICE_WIDTH = 64;

/**
 * How high to print the name of each line, next to where the line ends: apart from each other, and
 * above any price printed in the same place. Everything is given by its middle, in pixels.
 */
export function nameHeights(ends: { x: number; y: number }[], prices: { x: number; y: number }[]): number[] {
  const heights = ends.map((end) => end.y);
  if (heights.length === 2 && Math.abs(heights[0] - heights[1]) < LABEL_HEIGHT) {
    const upper = heights[0] <= heights[1] ? 0 : 1;
    const middle = (heights[0] + heights[1]) / 2;
    heights[upper] = middle - LABEL_HEIGHT / 2;
    heights[1 - upper] = middle + LABEL_HEIGHT / 2;
  }
  // from the lowest name up, each one clears what is already printed below it
  const printed = [...prices];
  for (const i of heights.map((_, at) => at).sort((a, b) => heights[b] - heights[a])) {
    for (const other of printed.sort((a, b) => b.y - a.y)) {
      const beside = Math.abs(ends[i].x - other.x) < PRICE_WIDTH;
      if (beside && Math.abs(heights[i] - other.y) < LABEL_HEIGHT) heights[i] = other.y - LABEL_HEIGHT;
    }
    printed.push({ x: ends[i].x, y: heights[i] });
  }
  return heights;
}
