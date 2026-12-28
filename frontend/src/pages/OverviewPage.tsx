import { lazy, Suspense } from 'react';
import PriceCurve from '../charts/PriceCurve';
import StackedShare, { type SharePart } from '../charts/StackedShare';
import { Headline, Hero, PickSelect } from '../components/Hero';
import { Odometer } from '../components/Odometer';
import { Panel, PendingPanel, TableDetails } from '../components/Panel';
import { BarList, ErrorState, Loading } from '../components/ui';
import { useI18n } from '../i18n/context';
import { api } from '../lib/api';
import { commonYears, gapKind, moveYear, priceGap, type YearPoint } from '../lib/curve';
import { RAW_LISTINGS } from '../lib/facts';
import { brandName } from '../lib/format';
import { histogramMedian } from '../lib/stats';
import type { BrandCount, ConditionCount, MarketStats, MileageDistribution, PriceBucket, YearTrend } from '../lib/types';
import { useApi } from '../lib/useApi';
import { useYears } from '../lib/useYears';

const Histogram = lazy(() => import('../charts/Histogram'));

/** Market-wide model years below this many listings are too thin to plot (2022: 26 listings). */
const MIN_MARKET_YEAR_LISTINGS = 100;

/** The comparison the page opens with: the newest year against one five years older. */
const YEARS_APART = 5;

/** Width of a price band in the histogram the API returns. */
const PRICE_BAND = 2000;

/** Conditions from best to worst: the order of the scale. Anything else is absence of data. */
const CONDITION_ORDER = ['new', 'like new', 'excellent', 'good', 'fair', 'salvage'];

export default function OverviewPage() {
  const { t, f, fill } = useI18n();
  const stats = useApi(api.stats, []);
  const trend = useApi(api.trend, []);
  const conditions = useApi(api.conditions, []);
  const histogram = useApi(api.histogram, []);
  const brands = useApi(() => api.topBrands(10), []);
  const mileage = useApi(api.mileageDistribution, []);

  // when nothing could be loaded, say it once instead of once per panel
  const resources = [stats, trend, conditions, histogram, brands, mileage];
  const down = resources.every((r) => r.status === 'error');

  if (stats.status === 'ready' && stats.data.total_vehicles === 0) {
    return (
      <Hero>
        <Headline template={t.states.empty} slots={{}}>
          {t.states.noGold}
        </Headline>
      </Hero>
    );
  }
  if (down || trend.status !== 'ready') {
    return (
      <>
        <Hero>
          <h1 className="visually-hidden">{t.pages.overview.title}</h1>
          <div className="hero-pending">
            {trend.status === 'error' ? (
              <ErrorState error={trend.error} onRetry={() => resources.forEach((r) => r.status === 'error' && r.retry())} />
            ) : (
              <Loading />
            )}
          </div>
        </Hero>
        {!down && panels()}
      </>
    );
  }

  const thin = trend.data.filter((y) => y.volume_year < MIN_MARKET_YEAR_LISTINGS);
  return (
    <>
      <MarketCurve trend={trend.data} />
      {panels()}
      <p className="page-note">
        {stats.status === 'ready' && `${fill(t.overview.kept, { kept: f.number(stats.data.total_vehicles), raw: f.number(RAW_LISTINGS) })} `}
        {thin.length === 1 && fill(t.overview.leftOutOne, { year: thin[0].year, count: f.number(thin[0].volume_year) })}
        {thin.length > 1 && fill(t.overview.leftOut, { min: MIN_MARKET_YEAR_LISTINGS, years: thin.map((y) => y.year).join(', ') })}
      </p>
    </>
  );

  function panels() {
    return (
      <div className="panels">
        {histogram.status === 'ready' && stats.status === 'ready' ? (
          <Prices buckets={histogram.data} stats={stats.data} />
        ) : (
          <PendingPanel title={t.overview.pending.prices} resource={histogram.status === 'ready' ? stats : histogram} span="wide" />
        )}
        {mileage.status === 'ready' ? <Mileage data={mileage.data} /> : <PendingPanel title={t.overview.pending.mileage} resource={mileage} span="narrow" />}
        {brands.status === 'ready' && stats.status === 'ready' ? (
          <Brands brands={brands.data} total={stats.data.total_vehicles} />
        ) : (
          <PendingPanel title={t.overview.pending.brands} resource={brands.status === 'ready' ? stats : brands} span="narrow" height={400} />
        )}
        {conditions.status === 'ready' ? (
          <Conditions conditions={conditions.data} />
        ) : (
          <PendingPanel title={t.overview.pending.condition} resource={conditions} span="wide" height={400} />
        )}
      </div>
    );
  }
}

/* ---------------------------------------------------------------- the curve */

function MarketCurve({ trend }: { trend: YearTrend[] }) {
  const { t, f, fill } = useI18n();
  const points: YearPoint[] = trend
    .filter((y) => y.volume_year >= MIN_MARKET_YEAR_LISTINGS)
    .map((y) => ({ year: y.year, price: y.avg_price_year, count: y.volume_year }))
    .sort((a, b) => a.year - b.year);
  const selectable = commonYears([points], [MIN_MARKET_YEAR_LISTINGS]);
  const newest = selectable[selectable.length - 1];
  const { years, move, commit } = useYears(selectable, newest ? { from_year: newest - YEARS_APART, to_year: newest } : null);

  const priceOf = (year: number) => points.find((p) => p.year === year)?.price ?? 0;
  const gap = years ? priceGap(priceOf(years[0]), priceOf(years[1])) : 0;
  const pick = (end: 'from' | 'to') =>
    years && (
      <PickSelect
        label={t.curve[end]}
        value={years[end === 'from' ? 0 : 1]}
        options={selectable.filter((y) => (end === 'from' ? y < years[1] : y > years[0])).map((y) => ({ value: y, label: String(y) }))}
        onChange={(year) => commit(moveYear(selectable, years, end, year))}
      />
    );

  return (
    <Hero>
      <Headline
        template={years ? t.overview.headline[gapKind(gap)] : t.pages.overview.title}
        slots={{ from: pick('from'), to: pick('to'), gap: f.percent(Math.abs(gap), 0) }}
      >
        {t.overview.intro}
      </Headline>
      <PriceCurve
        label={fill(t.overview.curveLabel, { from: points[0]?.year ?? '', to: newest ?? '' })}
        series={[{ name: t.overview.price, short: t.overview.price, points }]}
        selectable={selectable}
        years={years}
        onMove={move}
        onCommit={commit}
      />
      <TableDetails
        table={{
          caption: fill(t.overview.curveLabel, { from: points[0]?.year ?? '', to: newest ?? '' }),
          columns: [t.overview.year, t.overview.price, t.overview.volume],
          numeric: [1, 2],
          rows: [...points].reverse().map((p) => [p.year, f.money(p.price), f.number(p.count)]),
        }}
      />
    </Hero>
  );
}

/* ---------------------------------------------------------------- supporting panels */

function Prices({ buckets, stats }: { buckets: PriceBucket[]; stats: MarketStats }) {
  const { t, f, fill } = useI18n();
  const median = histogramMedian(buckets.map((b) => ({ start: b.price_range, count: b.count })), PRICE_BAND) ?? 0;
  // the median comes from $2,000 bands: more digits than that would be made up
  const title = fill(t.overview.pricesTitle, { median: f.money(Math.round(median / 100) * 100) });
  const range = (b: PriceBucket) => fill(t.overview.rangeTo, { from: f.money(b.price_range), to: f.money(b.price_range + PRICE_BAND) });
  return (
    <Panel
      icon="price"
      span="wide"
      title={title}
      help={fill(t.overview.pricesHelp, { average: f.money(stats.avg_market_price) })}
      table={{
        caption: title,
        columns: [t.overview.band, t.overview.volume],
        numeric: [1],
        rows: buckets.map((b) => [range(b), f.number(b.count)]),
      }}
    >
      <Suspense fallback={<Loading height={200} />}>
        <Histogram
          label={title}
          bins={buckets.map((b) => ({ start: b.price_range, count: b.count, title: range(b) }))}
          countName={t.overview.volume}
          formatCount={f.number}
          formatTick={f.compactMoney}
          tickEvery={20_000}
          markers={[
            { value: median, text: t.overview.median },
            { value: stats.avg_market_price, text: t.overview.average },
          ]}
        />
      </Suspense>
    </Panel>
  );
}

function Mileage({ data }: { data: MileageDistribution }) {
  const { t, f, fill } = useI18n();
  const median = data.median_odometer;
  const title = median === null ? t.overview.pending.mileage : fill(t.overview.mileageTitle, { median: f.number(median) });
  const range = (start: number) => fill(t.overview.milesRange, { from: f.number(start), to: f.number(start + data.bucket_size) });
  return (
    <Panel
      icon="mileage"
      span="narrow"
      title={title}
      help={t.overview.mileageHelp}
      table={{
        caption: title,
        columns: [t.overview.mileageBand, t.overview.volume],
        numeric: [1],
        rows: data.buckets.map((b) => [range(b.odometer_range), f.number(b.count)]),
      }}
    >
      {median !== null && <Odometer miles={median} />}
      <Suspense fallback={<Loading height={200} />}>
        <Histogram
          label={title}
          bins={data.buckets.map((b) => ({ start: b.odometer_range, count: b.count, title: range(b.odometer_range) }))}
          countName={t.overview.volume}
          formatCount={f.number}
          formatTick={(v) => `${f.number(v / 1000)}k`}
          tickEvery={50_000}
          markers={median === null ? [] : [{ value: median, text: t.overview.median }]}
        />
      </Suspense>
    </Panel>
  );
}

function Brands({ brands, total }: { brands: BrandCount[]; total: number }) {
  const { t, f, fill } = useI18n();
  const top = brands[0];
  return (
    <Panel
      icon="ranking"
      span="narrow"
      title={top ? fill(t.overview.brandsTitle, { brand: brandName(top.manufacturer), pct: f.percent((top.count / total) * 100, 0) }) : t.overview.pending.brands}
      help={t.overview.brandsHelp}
    >
      <BarList
        label={t.overview.brandsHelp}
        items={brands.map((b, i) => ({ label: brandName(b.manufacturer), value: b.count, display: f.number(b.count), highlight: i === 0 }))}
      />
    </Panel>
  );
}

function Conditions({ conditions }: { conditions: ConditionCount[] }) {
  const { t, f, fill } = useI18n();
  const total = conditions.reduce((sum, c) => sum + c.count, 0) || 1;
  // in the order of the scale; whatever is not on it (the seller said nothing) goes last
  const rank = (c: ConditionCount) => (CONDITION_ORDER.includes(c.condition) ? CONDITION_ORDER.indexOf(c.condition) : CONDITION_ORDER.length);
  const parts: SharePart[] = [...conditions]
    .sort((a, b) => rank(a) - rank(b))
    .map((c) => ({
      key: c.condition,
      name: t.conditions[c.condition] ?? c.condition,
      value: c.count,
      share: f.percent((c.count / total) * 100, c.count / total < 0.01 ? 1 : 0),
      tone: rank(c) < CONDITION_ORDER.length ? ((rank(c) + 1) as SharePart['tone']) : 'missing',
    }));
  const stated = parts.filter((p) => p.tone !== 'missing').reduce((sum, p) => sum + p.value, 0);
  const title = fill(t.overview.conditionTitle, { pct: f.percent((stated / total) * 100, 0) });
  return (
    <Panel
      icon="condition"
      span="wide"
      title={title}
      help={t.overview.conditionHelp}
      table={{
        caption: title,
        columns: [t.overview.condition, t.overview.volume, t.overview.share],
        numeric: [1, 2],
        rows: parts.map((p) => [p.name, f.number(p.value), f.percent((p.value / total) * 100)]),
      }}
    >
      <StackedShare parts={parts} />
    </Panel>
  );
}
