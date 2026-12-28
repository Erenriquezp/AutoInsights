// Every vehicle that can be chosen: the brands, then the models of each one.

import { useEffect, useState } from 'react';
import { api } from './api';

export interface BrandModels {
  brand: string;
  models: string[];
}

export interface Vehicle {
  brand: string;
  model: string;
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '');

/** Vehicles whose brand and model contain every word typed. "f150", "F-150" and "f 150" are the same. */
export function searchCatalog(catalog: BrandModels[], query: string, exclude?: Vehicle): BrandModels[] {
  const words = plain(query).split(' ').filter(Boolean);
  return catalog
    .map(({ brand, models }) => ({
      brand,
      models: models.filter((model) => {
        if (exclude?.brand === brand && exclude.model === model) return false;
        // the space around names, not inside a code: "mercedes-benz" is found as one word or as two
        const name = `${plain(brand)} ${plain(model)} ${plain(brand.replace(/-/g, ' '))}`;
        return words.every((word) => name.includes(word));
      }),
    }))
    .filter(({ models }) => models.length > 0);
}

/**
 * The models of each brand, a few requests at a time: the API runs on a small number of
 * instances, and forty requests at once would be refused. A brand that fails is reported, not fatal.
 */
export async function loadModels(
  brands: string[],
  fetchModels: (brand: string) => Promise<string[]>,
  onProgress?: (loaded: BrandModels[]) => void,
  atOnce = 4,
): Promise<{ loaded: BrandModels[]; failed: string[] }> {
  const found = new Map<string, string[]>();
  const failed: string[] = [];
  const loaded = () => brands.flatMap((brand) => (found.has(brand) ? [{ brand, models: found.get(brand) as string[] }] : []));
  const queue = [...brands];
  async function work() {
    for (let brand = queue.shift(); brand !== undefined; brand = queue.shift()) {
      try {
        found.set(brand, await fetchModels(brand));
        onProgress?.(loaded());
      } catch {
        failed.push(brand);
      }
    }
  }
  await Promise.all(Array.from({ length: atOnce }, work));
  return { loaded: loaded(), failed };
}

// kept for the visit: opening the search again does not ask for it again
let brandList: string[] | null = null;
const known = new Map<string, string[]>();

export interface Catalog {
  status: 'loading' | 'ready' | 'error';
  brands: BrandModels[];
  /** brands whose models did not load; opening the search again retries them */
  failed: string[];
  error?: unknown;
}

/** Load the catalog while `wanted`. What is known shows at once, the rest as it arrives. */
export function useCatalog(wanted: boolean): Catalog & { retry: () => void } {
  const [catalog, setCatalog] = useState<Catalog>({ status: 'loading', brands: [], failed: [] });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    async function load() {
      brandList ??= await api.brands();
      const fetchModels = async (brand: string) => {
        const models = known.get(brand) ?? (await api.models(brand));
        known.set(brand, models);
        return models;
      };
      const { loaded, failed } = await loadModels(brandList, fetchModels, (brands) => active && setCatalog({ status: 'loading', brands, failed: [] }));
      if (active) setCatalog(loaded.length === 0 && failed.length > 0 ? { status: 'error', brands: [], failed } : { status: 'ready', brands: loaded, failed });
    }
    load().catch((error: unknown) => active && setCatalog({ status: 'error', brands: [], failed: [], error }));
    return () => {
      active = false;
    };
  }, [wanted, attempt]);
  function retry() {
    setCatalog({ status: 'loading', brands: [], failed: [] });
    setAttempt((n) => n + 1);
  }
  return { ...catalog, retry };
}
