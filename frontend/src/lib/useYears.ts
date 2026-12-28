import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { yearsFromUrl, type YearPair } from './curve';
import type { FiveYearChange } from './types';

/**
 * The two years a curve compares. They live in the URL (?from=2016&to=2021), so a view can be
 * shared. While one is being dragged only the page knows; `commit` writes the URL, replacing the
 * entry, so the Back button leaves the page instead of undoing years.
 */
export function useYears(selectable: number[], change: Pick<FiveYearChange, 'from_year' | 'to_year'> | null) {
  const [params, setParams] = useSearchParams();
  const url = params.toString();
  // valid only for the URL it was made on: once that changes, the URL is the truth again
  const [draft, setDraft] = useState<{ url: string; years: YearPair } | null>(null);
  const saved = yearsFromUrl(selectable, change, params.get('from'), params.get('to'));
  const years = saved && draft?.url === url ? draft.years : saved;

  const move = (next: YearPair) => setDraft({ url, years: next });
  const commit = (next: YearPair) => {
    setDraft({ url, years: next });
    setParams(
      (current) => {
        const target = new URLSearchParams(current);
        target.set('from', String(next[0]));
        target.set('to', String(next[1]));
        return target;
      },
      { replace: true },
    );
  };
  return { years, move, commit };
}
