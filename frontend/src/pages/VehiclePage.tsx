import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import PriceCurve from '../charts/PriceCurve';
import { Headline, Hero, PickButton, PickSelect } from '../components/Hero';
import { Panel, PendingPanel, TableDetails } from '../components/Panel';
import { Button, ErrorState, Loading } from '../components/ui';
import { VehiclePicker } from '../components/VehiclePicker';
import { useI18n } from '../i18n/context';
import { api, ApiError } from '../lib/api';
import type { Vehicle } from '../lib/catalog';
import { commonYears, gapKind, moveYear, priceGap, type YearPoint } from '../lib/curve';
import { modelName, vehicleName } from '../lib/format';
import { binnedMedians, retention } from '../lib/stats';
import type { MileagePoint, VehicleAnalysis } from '../lib/types';
import { useApi, type Resource } from '../lib/useApi';
import { useYears } from '../lib/useYears';

const LinesChart = lazy(() => import('../charts/LinesChart'));
const ScatterPlot = lazy(() => import('../charts/ScatterPlot'));

/** The page opens on the vehicle with the most listings instead of an empty form. */
const EXAMPLE: Vehicle = { brand: 'ford', model: 'f-150' };

/** Width of the odometer bands whose median price is drawn over the dots. */
const MILEAGE_BAND = 20_000;

const CHART_HEIGHT = 272;

/** Which vehicle of the page: the one it is about, or the one it is compared with. */
type Slot = 'main' | 'other';

/** The controls of the headline, by id: the search gives the focus back to the one it changed. */
const PICK_ID: Record<Slot, string> = { main: 'pick-main', other: 'pick-other' };

const same = (a: Vehicle, b: Vehicle | null) => b !== null && a.brand === b.brand && a.model === b.model;
const notFound = (resource: Resource<unknown>) => resource.error instanceof ApiError && resource.error.status === 404;

export default function VehiclePage() {
  const { t, fill } = useI18n();
  const [params, setParams] = useSearchParams();
  const read = (brand: string, model: string): Vehicle | null => {
    const [b, m] = [params.get(brand), params.get(model)];
    return b && m ? { brand: b, model: m } : null;
  };
  const main = read('brand', 'model') ?? EXAMPLE;
  const asked = read('vs_brand', 'vs_model');
  // a vehicle against itself is not a comparison
  const other = same(main, asked) ? null : asked;

  const analysis = useApi(() => api.vehicle(main.brand, main.model), [main.brand, main.model]);
  const mileage = useApi(() => api.mileage(main.brand, main.model), [main.brand, main.model]);
  const otherAnalysis = useApi(() => api.vehicle(other?.brand ?? '', other?.model ?? ''), [other?.brand, other?.model], other !== null);
  const otherMileage = useApi(() => api.mileage(other?.brand ?? '', other?.model ?? ''), [other?.brand, other?.model], other !== null);

  const [picking, setPicking] = useState<Slot | null>(null);
  const settled = analysis.status !== 'loading' && (!other || otherAnalysis.status !== 'loading');

  // after a choice the headline is drawn again: the focus goes back to the word that changed
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    if (!settled || !refocus.current) return;
    document.getElementById(refocus.current)?.focus({ preventScroll: true });
    refocus.current = null;
  }, [settled, params]);

  function show(slot: Slot, vehicle: Vehicle | null) {
    const next = new URLSearchParams(params);
    const [brand, model] = slot === 'main' ? ['brand', 'model'] : ['vs_brand', 'vs_model'];
    if (vehicle) {
      next.set(brand, vehicle.brand);
      next.set(model, vehicle.model);
    } else {
      next.delete(brand);
      next.delete(model);
    }
    // another vehicle opens on its own five-year gap; a comparison keeps the years on screen
    if (slot === 'main' && !other) {
      next.delete('from');
      next.delete('to');
    }
    refocus.current = vehicle ? PICK_ID[slot] : 'compare';
    setPicking(null);
    setParams(next);
  }

  const picker = picking && (
    <VehiclePicker
      current={picking === 'main' ? main : (other ?? undefined)}
      exclude={picking === 'main' ? (other ?? undefined) : main}
      onChoose={(vehicle) => show(picking, vehicle)}
      onClose={() => setPicking(null)}
    />
  );
  const pick = (slot: Slot, vehicle: Vehicle) => {
    const name = vehicleName(vehicle.brand, vehicle.model);
    return (
      <PickButton id={PICK_ID[slot]} label={fill(t.vehicle.change, { vehicle: name })} onClick={() => setPicking(slot)}>
        {name}
      </PickButton>
    );
  };

  if (!settled || (analysis.status === 'error' && !notFound(analysis))) {
    return (
      <>
        <Hero>
          <h1 className="visually-hidden">{t.pages.vehicle.title}</h1>
          <div className="hero-pending">
            {analysis.status === 'error' ? (
              <ErrorState
                error={analysis.error}
                onRetry={() => [analysis, mileage].forEach((r) => r.status === 'error' && r.retry())}
              />
            ) : (
              <Loading />
            )}
          </div>
        </Hero>
        {picker}
      </>
    );
  }

  if (analysis.status !== 'ready') {
    return (
      <>
        <Hero>
          <Headline template={t.vehicle.headline.none} slots={{ vehicle: pick('main', main) }}>
            {t.vehicle.introNone}
          </Headline>
        </Hero>
        {picker}
      </>
    );
  }

  const comparable = other && otherAnalysis.status === 'ready' ? otherAnalysis.data : null;
  const sides: Side[] = [{ vehicle: main, analysis: analysis.data, mileage }];
  if (other && comparable) sides.push({ vehicle: other, analysis: comparable, mileage: otherMileage });

  return (
    <>
      <VehicleCurve
        sides={sides}
        picks={{ vehicle: pick('main', main), other: other && pick('other', other) }}
        actions={
          <Button id="compare" icon={other ? 'close' : 'compare'} onClick={() => (other ? show('other', null) : setPicking('other'))}>
            {other ? t.vehicle.remove : t.vehicle.compare}
          </Button>
        }
        problem={
          other && !comparable ? (
            notFound(otherAnalysis) ? (
              <p role="alert">{fill(t.vehicle.otherNotFound, { vehicle: vehicleName(other.brand, other.model) })}</p>
            ) : (
              <ErrorState error={otherAnalysis.error} onRetry={otherAnalysis.retry} height={96} />
            )
          ) : null
        }
      />
      <div className="panels">
        <MileagePanel sides={sides} />
        <RetentionPanel sides={sides} />
      </div>
      <LeftOut sides={sides} />
      {picker}
    </>
  );
}

/* ---------------------------------------------------------------- the curve */

interface Side {
  vehicle: Vehicle;
  analysis: VehicleAnalysis;
  mileage: Resource<MileagePoint[]>;
}

const nameOf = ({ vehicle }: Side) => vehicleName(vehicle.brand, vehicle.model);

/** Every model year of a vehicle, oldest first. */
const pointsOf = ({ analysis }: Side): YearPoint[] =>
  analysis.history.map((h) => ({ year: h.year, price: h.avg_price, count: h.count })).sort((a, b) => a.year - b.year);

/** The ones with enough listings to trust their average. */
const reliableOf = (side: Side) => pointsOf(side).filter((p) => p.count >= side.analysis.summary.min_year_listings);

interface VehicleCurveProps {
  sides: Side[];
  picks: { vehicle: ReactNode; other: ReactNode };
  actions: ReactNode;
  problem: ReactNode;
}

function VehicleCurve({ sides, picks, actions, problem }: VehicleCurveProps) {
  const { t, f, fill } = useI18n();
  const [main, other] = sides;
  const { summary } = main.analysis;
  const min = summary.min_year_listings;
  const series = sides.map((side) => ({ name: nameOf(side), short: modelName(side.vehicle.model), points: reliableOf(side) }));
  const selectable = commonYears(
    series.map((s) => s.points),
    sides.map((side) => side.analysis.summary.min_year_listings),
  );
  const { years, move, commit } = useYears(selectable, summary.five_year_change);

  const gaps = series.map(({ points }) => {
    const priceOf = (year?: number) => points.find((p) => p.year === year)?.price ?? 0;
    return priceGap(priceOf(years?.[0]), priceOf(years?.[1]));
  });
  // in a comparison the sign carries the direction: a minus means the older one asks more
  const signed = (gap: number) => (gapKind(gap) === 'more' ? '−' : '') + f.percent(Math.abs(gap), 0);
  const pickYear = (end: 'from' | 'to') =>
    years && (
      <PickSelect
        label={t.curve[end]}
        value={years[end === 'from' ? 0 : 1]}
        options={selectable.filter((y) => (end === 'from' ? y < years[1] : y > years[0])).map((y) => ({ value: y, label: String(y) }))}
        onChange={(year) => commit(moveYear(selectable, years, end, year))}
      />
    );

  const { headline } = t.vehicle;
  const template = other ? (years ? headline.compare : headline.noOverlap) : years ? headline[gapKind(gaps[0])] : headline.single;
  const intro = other
    ? years
      ? t.vehicle.introCompare
      : fill(t.vehicle.introNoOverlap, { min })
    : fill(years ? t.vehicle.intro : t.vehicle.introSingle, { listings: f.number(summary.total_samples), min });
  const label = fill(other ? t.vehicle.compareLabel : t.vehicle.curveLabel, { vehicle: nameOf(main), other: other ? nameOf(other) : '' });
  const drawn = series.some((s) => s.points.length > 0);
  const allYears = [...new Set(series.flatMap((s) => s.points.map((p) => p.year)))].sort((a, b) => b - a);

  return (
    <Hero>
      <Headline
        template={template}
        slots={{
          ...picks,
          from: pickYear('from'),
          to: pickYear('to'),
          gap: other ? signed(gaps[0]) : f.percent(Math.abs(gaps[0]), 0),
          otherGap: other ? signed(gaps[1]) : '',
          price: f.money(summary.avg_price),
        }}
        actions={actions}
      >
        {intro}
      </Headline>
      {problem && <div className="hero-problem">{problem}</div>}
      {drawn && (
        <>
          <PriceCurve label={label} series={series} selectable={selectable} years={years} onMove={move} onCommit={commit} />
          <TableDetails
            table={
              other
                ? {
                    caption: label,
                    columns: [t.overview.year, ...series.map((s) => s.name)],
                    numeric: [1, 2],
                    rows: allYears.map((year) => [
                      year,
                      ...series.map((s) => {
                        const point = s.points.find((p) => p.year === year);
                        return point ? f.money(point.price) : '—';
                      }),
                    ]),
                  }
                : {
                    caption: label,
                    columns: [t.overview.year, t.overview.price, t.overview.volume],
                    numeric: [1, 2],
                    rows: pointsOf(main)
                      .reverse()
                      .map((p) => [p.year, f.money(p.price), f.number(p.count)]),
                  }
            }
          />
        </>
      )}
    </Hero>
  );
}

/** Which model years the curve does not show, and why. */
function LeftOut({ sides }: { sides: Side[] }) {
  const { t, fill } = useI18n();
  const min = sides[0].analysis.summary.min_year_listings;
  const thin = pointsOf(sides[0]).filter((p) => p.count < min);
  if (sides.length > 1) return <p className="page-note">{fill(t.vehicle.leftOutTwo, { min })}</p>;
  if (thin.length === 0) return null;
  return <p className="page-note">{fill(t.vehicle.leftOut, { min, years: thin.map((p) => p.year).join(', ') })}</p>;
}

/* ---------------------------------------------------------------- price and mileage */

function MileagePanel({ sides }: { sides: Side[] }) {
  const { t, f, fill } = useI18n();
  const waiting = sides.find((s) => s.mileage.status !== 'ready');
  if (waiting) return <PendingPanel title={t.vehicle.mileageTitle} resource={waiting.mileage} span="wide" height={400} />;

  const series = sides.map((side) => ({ name: nameOf(side), points: (side.mileage.data ?? []).map((p) => ({ x: p.odometer, y: p.price })) }));
  const medians = series.map((s) => binnedMedians(s.points, MILEAGE_BAND));
  const count = series.reduce((sum, s) => sum + s.points.length, 0);
  // the title claims it only when the medians show it
  const falls = medians.every((bins) => bins.length > 1 && bins[bins.length - 1].median < bins[0].median);
  const title = falls ? t.vehicle.mileageFalls : t.vehicle.mileageTitle;
  const bin = f.number(MILEAGE_BAND);
  const range = (from: number, to: number) => fill(t.overview.milesRange, { from: f.number(from), to: f.number(to) });
  const bands = [...new Set(medians.flatMap((bins) => bins.map((b) => b.from)))].sort((a, b) => a - b);

  if (count === 0) {
    return (
      <Panel icon="mileage" span="wide" title={title}>
        <p>{t.vehicle.noMileage}</p>
      </Panel>
    );
  }
  return (
    <Panel
      icon="mileage"
      span="wide"
      title={title}
      help={sides.length > 1 ? fill(t.vehicle.mileageHelpTwo, { bin }) : fill(t.vehicle.mileageHelp, { bin, count: f.number(count) })}
      table={{
        caption: title,
        columns: [t.vehicle.mileageBand, ...(sides.length > 1 ? series.map((s) => s.name) : [t.vehicle.medianPrice])],
        numeric: [1, 2],
        rows: bands.map((from) => [
          range(from, from + MILEAGE_BAND),
          ...medians.map((bins) => {
            const found = bins.find((b) => b.from === from);
            return found ? f.money(found.median) : '—';
          }),
        ]),
      }}
    >
      <Suspense fallback={<Loading height={CHART_HEIGHT} />}>
        <ScatterPlot
          label={title}
          series={series}
          binSize={MILEAGE_BAND}
          medianName={t.vehicle.medianPrice}
          countName={t.overview.volume}
          rangeTitle={range}
          formatX={(v) => `${f.number(Math.round(v / 1000))}k`}
          formatY={f.money}
          formatAxisY={f.compactMoney}
          formatCount={f.number}
          height={CHART_HEIGHT}
        />
      </Suspense>
    </Panel>
  );
}

/* ---------------------------------------------------------------- price and age */

function RetentionPanel({ sides }: { sides: Side[] }) {
  const { t, f, fill } = useI18n();
  const series = sides.map((side) => ({ name: nameOf(side), kept: retention(pointsOf(side), side.analysis.summary.min_year_listings) }));
  const two = series.length > 1;
  const newest = series[0].kept[0]?.year ?? '';
  const ageTitle = (age: number) => (age === 0 ? t.vehicle.ageNewest : fill(age === 1 ? t.vehicle.ageOlderOne : t.vehicle.ageOlder, { years: age }));
  const ages = [...new Set(series.flatMap((s) => s.kept.map((k) => k.age)))].sort((a, b) => a - b);
  // the figure people ask about: what is left after five years
  const five = two ? undefined : series[0].kept.find((k) => k.age === 5);

  // a comparison where only one of the two has a line says so
  const missing = series.filter((s) => s.kept.length < 2).map((s) => fill(t.vehicle.noRetentionOf, { vehicle: s.name }));

  if (missing.length === series.length) {
    return (
      <Panel icon="falling" span="narrow" title={t.vehicle.retentionTitle}>
        <p>{t.vehicle.noRetention}</p>
      </Panel>
    );
  }
  return (
    <Panel
      icon="falling"
      span="narrow"
      title={t.vehicle.retentionTitle}
      help={two ? [t.vehicle.retentionHelpTwo, ...missing].join(' ') : fill(t.vehicle.retentionHelp, { year: newest })}
      table={{
        caption: t.vehicle.retentionTitle,
        columns: [t.vehicle.age, ...(two ? series.map((s) => s.name) : [t.vehicle.kept])],
        numeric: [1, 2],
        rows: ages.map((age) => [
          ageTitle(age),
          ...series.map((s) => {
            const found = s.kept.find((k) => k.age === age);
            return found ? f.percent(found.pct, 0) : '—';
          }),
        ]),
      }}
    >
      <Suspense fallback={<Loading height={CHART_HEIGHT} />}>
        <LinesChart
          label={t.vehicle.retentionTitle}
          series={series.map((s) => ({
            name: two ? s.name : t.vehicle.kept,
            points: s.kept.map((k) => ({ x: k.age, y: k.pct })),
            mark: five ? { x: five.age, text: fill(t.vehicle.keptMark, { pct: f.percent(five.pct, 0), years: five.age }) } : undefined,
          }))}
          titleFor={ageTitle}
          formatX={String}
          formatValue={(v) => f.percent(v, 0)}
          formatAxis={(v) => f.percent(v, 0)}
          height={CHART_HEIGHT}
        />
      </Suspense>
    </Panel>
  );
}
