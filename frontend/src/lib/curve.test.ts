import { describe, expect, it } from 'vitest';
import { commonYears, defaultYears, fitYears, gapKind, moveYear, nameHeights, priceGap, type YearPoint, yearsFromUrl } from './curve';

const series = (...points: [year: number, count: number][]): YearPoint[] =>
  points.map(([year, count]) => ({ year, price: 10_000, count }));

describe('commonYears', () => {
  it('keeps the years with enough listings, oldest first', () => {
    expect(commonYears([series([2020, 300], [2018, 100], [2022, 26])], [100])).toEqual([2018, 2020]);
  });

  it('keeps only the years every vehicle has, each against its own minimum', () => {
    const a = series([2015, 40], [2016, 40], [2017, 5]);
    const b = series([2016, 25], [2017, 25], [2018, 25]);
    expect(commonYears([a, b], [20, 20])).toEqual([2016]);
  });

  it('is empty when nothing overlaps or there is nothing', () => {
    expect(commonYears([series([2001, 90]), series([2012, 90])], [20, 20])).toEqual([]);
    expect(commonYears([], [])).toEqual([]);
  });
});

describe('priceGap', () => {
  it('is how much less the older year asks, as a share of the newer one', () => {
    expect(Math.round(priceGap(24_478, 42_427))).toBe(42);
  });

  it('is negative when the older year asks more', () => {
    expect(Math.round(priceGap(10_775, 6_685))).toBe(-61);
  });

  it('does not divide by zero', () => {
    expect(priceGap(5_000, 0)).toBe(0);
  });
});

describe('gapKind', () => {
  it('follows the rounded percentage that is shown', () => {
    expect(gapKind(42.3)).toBe('less');
    expect(gapKind(-61.2)).toBe('more');
    expect(gapKind(0.4)).toBe('same');
    expect(gapKind(-0.4)).toBe('same');
  });
});

describe('fitYears', () => {
  const years = [2010, 2012, 2016, 2021];

  it('keeps valid years', () => {
    expect(fitYears(years, 2012, 2021)).toEqual([2012, 2021]);
  });

  it('moves unknown years to the closest known one', () => {
    expect(fitYears(years, 1950, 2050)).toEqual([2010, 2021]);
    expect(fitYears(years, 2013, 2020)).toEqual([2012, 2021]);
  });

  it('puts swapped years in order', () => {
    expect(fitYears(years, 2021, 2012)).toEqual([2012, 2021]);
  });

  it('uses the ends for anything that is not a number', () => {
    expect(fitYears(years, NaN, NaN)).toEqual([2010, 2021]);
    expect(fitYears(years, NaN, 2016)).toEqual([2010, 2016]);
  });

  it('never returns the same year twice', () => {
    expect(fitYears(years, 2016, 2016)).toEqual([2012, 2016]);
    expect(fitYears(years, 2010, 2010)).toEqual([2010, 2012]);
  });

  it('has nothing to offer with fewer than two years', () => {
    expect(fitYears([2016], 2016, 2016)).toBeNull();
    expect(fitYears([], 2016, 2021)).toBeNull();
  });
});

describe('moveYear', () => {
  const years = [2010, 2012, 2016, 2021];

  it('moves one end to the closest year', () => {
    expect(moveYear(years, [2010, 2021], 'from', 2015)).toEqual([2016, 2021]);
    expect(moveYear(years, [2010, 2021], 'to', 2013)).toEqual([2010, 2012]);
  });

  it('never lets one year reach or cross the other', () => {
    expect(moveYear(years, [2010, 2016], 'from', 2030)).toEqual([2012, 2016]);
    expect(moveYear(years, [2012, 2021], 'to', 1990)).toEqual([2012, 2016]);
  });

  it('stays put when there is no room', () => {
    expect(moveYear(years, [2010, 2012], 'from', 2021)).toEqual([2010, 2012]);
  });
});

describe('defaultYears', () => {
  const years = [2010, 2012, 2016, 2021];

  it('starts at the five-year change the API reports', () => {
    expect(defaultYears(years, { from_year: 2016, to_year: 2021 })).toEqual([2016, 2021]);
  });

  it('falls back to the ends when there is none', () => {
    expect(defaultYears(years, null)).toEqual([2010, 2021]);
  });

  it('is null with fewer than two years', () => {
    expect(defaultYears([2016], null)).toBeNull();
  });
});

describe('yearsFromUrl', () => {
  const years = [2010, 2012, 2016, 2021];
  const start = { from_year: 2016, to_year: 2021 };

  it('reads the years of a shared link', () => {
    expect(yearsFromUrl(years, start, '2010', '2012')).toEqual([2010, 2012]);
  });

  it('opens with the default when the link has none, or nonsense', () => {
    expect(yearsFromUrl(years, start, null, null)).toEqual([2016, 2021]);
    expect(yearsFromUrl(years, start, 'abc', '')).toEqual([2016, 2021]);
    expect(yearsFromUrl(years, start, '-1', '20.5')).toEqual([2016, 2021]);
  });

  it('repairs years that do not exist or come swapped', () => {
    expect(yearsFromUrl(years, start, '2050', '1900')).toEqual([2010, 2021]);
  });

  it('is null when there is nothing to compare', () => {
    expect(yearsFromUrl([2016], start, '2010', '2012')).toBeNull();
  });
});

describe('nameHeights', () => {
  it('leaves names that have room where their lines end', () => {
    expect(nameHeights([{ x: 500, y: 100 }, { x: 500, y: 160 }], [])).toEqual([100, 160]);
  });

  it('moves apart the names of lines that finish together', () => {
    expect(nameHeights([{ x: 500, y: 104 }, { x: 500, y: 100 }], [])).toEqual([112, 92]);
  });

  it('keeps both names above the price printed at the same place', () => {
    // the price of the newest year sits under the lower line, right where the names go
    expect(nameHeights([{ x: 500, y: 104 }, { x: 500, y: 100 }], [{ x: 500, y: 124 }])).toEqual([104, 84]);
  });

  it('ignores a price printed far from the end of the lines', () => {
    expect(nameHeights([{ x: 500, y: 104 }, { x: 500, y: 100 }], [{ x: 300, y: 124 }])).toEqual([112, 92]);
  });
});
