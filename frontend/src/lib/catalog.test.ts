import { describe, expect, it } from 'vitest';
import { loadModels, searchCatalog, type BrandModels } from './catalog';

const catalog: BrandModels[] = [
  { brand: 'ford', models: ['f-150', 'f-250', 'fusion'] },
  { brand: 'mercedes-benz', models: ['c-class'] },
  { brand: 'toyota', models: ['4runner', 'land cruiser', 'rav4'] },
];

describe('searchCatalog', () => {
  it('returns everything for an empty search', () => {
    expect(searchCatalog(catalog, '  ')).toEqual(catalog);
  });

  it('finds a model however its code is typed', () => {
    const f150 = [{ brand: 'ford', models: ['f-150'] }];
    expect(searchCatalog(catalog, 'F-150')).toEqual(f150);
    expect(searchCatalog(catalog, 'f150')).toEqual(f150);
    expect(searchCatalog(catalog, 'ford f 150')).toEqual(f150);
  });

  it('finds by brand, by part of a word, and in any order', () => {
    expect(searchCatalog(catalog, 'mercedes benz')).toEqual([catalog[1]]);
    expect(searchCatalog(catalog, 'cruiser toyota')).toEqual([{ brand: 'toyota', models: ['land cruiser'] }]);
    expect(searchCatalog(catalog, 'fus')).toEqual([{ brand: 'ford', models: ['fusion'] }]);
  });

  it('leaves out the vehicle it would be compared with', () => {
    expect(searchCatalog(catalog, 'mercedes', { brand: 'mercedes-benz', model: 'c-class' })).toEqual([]);
    expect(searchCatalog(catalog, 'ford', { brand: 'ford', model: 'f-150' })[0].models).toEqual(['f-250', 'fusion']);
  });

  it('is empty when nothing matches', () => {
    expect(searchCatalog(catalog, 'zeppelin')).toEqual([]);
  });
});

describe('loadModels', () => {
  const wait = () => new Promise((resolve) => setTimeout(resolve, 1));

  it('keeps the brands that load when one fails, in the order given', async () => {
    const result = await loadModels(['b', 'a', 'c'], async (brand) => {
      await wait();
      if (brand === 'a') throw new Error('down');
      return [`${brand}1`];
    });
    expect(result).toEqual({
      loaded: [
        { brand: 'b', models: ['b1'] },
        { brand: 'c', models: ['c1'] },
      ],
      failed: ['a'],
    });
  });

  it('asks for a few brands at a time', async () => {
    let running = 0;
    let most = 0;
    await loadModels(
      Array.from({ length: 12 }, (_, i) => `b${i}`),
      async () => {
        most = Math.max(most, ++running);
        await wait();
        running--;
        return [];
      },
      undefined,
      4,
    );
    expect(most).toBe(4);
  });

  it('reports what it has after every brand', async () => {
    const seen: number[] = [];
    await loadModels(['a', 'b'], async () => ['x'], (loaded) => seen.push(loaded.length));
    expect(seen).toEqual([1, 2]);
  });
});
