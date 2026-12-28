import { useState } from 'react';
import StateMap from '../charts/StateMap';
import { StateShape } from '../charts/StateShape';
import { STATE_NAMES } from '../charts/usStates';
import { Headline, Hero, PickSelect } from '../components/Hero';
import { Icon } from '../components/Icon';
import { Panel, TableDetails } from '../components/Panel';
import { BarList, ErrorState, Loading, Toggle } from '../components/ui';
import { useI18n } from '../i18n/context';
import { api } from '../lib/api';
import type { StateStats } from '../lib/types';
import { LISTING_CUTS, PRICE_CUTS, stepOf, stepRanges } from '../lib/stats';
import { useApi } from '../lib/useApi';
import './GeographyPage.css';

type Metric = 'listings' | 'price';

const stateName = (code: string) => STATE_NAMES[code] ?? code.toUpperCase();

export default function GeographyPage() {
  const { t } = useI18n();
  const states = useApi(api.states, []);
  if (states.status === 'ready' && states.data.length > 0) return <States states={states.data} />;
  return (
    <Hero>
      <h1 className="visually-hidden">{t.pages.geography.title}</h1>
      <div className="hero-pending">
        {states.status === 'loading' ? <Loading /> : <ErrorState error={states.error} onRetry={states.retry} />}
      </div>
    </Hero>
  );
}

function States({ states }: { states: StateStats[] }) {
  const { t, f, fill } = useI18n();
  const [chosen, setChosen] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>('listings');

  const byCount = [...states].sort((a, b) => b.count - a.count);
  const byPrice = [...states].sort((a, b) => b.avg_price - a.avg_price);
  const total = states.reduce((sum, s) => sum + s.count, 0);
  // weighted by listings: the same national average as the market figures
  const national = states.reduce((sum, s) => sum + s.count * s.avg_price, 0) / total;
  const current = byCount.find((s) => s.state === chosen) ?? byCount[0];
  const share = (current.count / total) * 100;
  const gap = (current.avg_price / national - 1) * 100;

  const cuts = metric === 'listings' ? LISTING_CUTS : PRICE_CUTS;
  const show = metric === 'listings' ? f.number : f.money;
  const ranges = stepRanges(cuts).map(({ from, to }) =>
    from === null ? fill(t.geography.under, { value: show(cuts[0]) }) : to === null ? fill(t.geography.orMore, { value: show(from) }) : `${show(from)}–${show(to)}`,
  );
  const metrics = [
    { value: 'listings' as const, label: t.geography.listings, icon: 'listings' as const },
    { value: 'price' as const, label: t.geography.avgPrice, icon: 'price' as const },
  ];
  const topThree = byCount.slice(0, 3).reduce((sum, s) => sum + s.count, 0);
  const [highest, lowest] = [byPrice[0], byPrice[byPrice.length - 1]];
  const priceBar = (s: StateStats, i: number) => ({
    mark: <StateShape code={s.state} />,
    label: stateName(s.state),
    value: s.avg_price,
    display: f.money(s.avg_price),
    highlight: s === highest || s === lowest,
    apart: i === 5,
  });

  return (
    <>
      <Hero>
        <Headline
          template={t.geography.headline}
          slots={{
            state: (
              <PickSelect
                label={t.geography.state}
                value={current.state}
                options={states.map((s) => ({ value: s.state, label: stateName(s.state) })).sort((a, b) => a.label.localeCompare(b.label))}
                onChange={setChosen}
              />
            ),
            pct: f.percent(share, share < 0.1 ? 2 : 1),
            price: f.money(current.avg_price),
          }}
          actions={<Toggle label={t.geography.colorBy} value={metric} options={metrics} onChange={setMetric} />}
        >
          {t.geography.intro}
        </Headline>
        <div className="geo">
          <div className="geo-state">
            <StateShape code={current.state} size={88} />
          <dl className="geo-figures">
            <div>
              <dt>
                <Icon name="listings" size={18} />
                {t.geography.listings}
              </dt>
              <dd>
                <strong>{f.number(current.count)}</strong>
                {fill(t.geography.rank, { rank: byCount.indexOf(current) + 1, total: byCount.length })}
              </dd>
            </div>
            <div>
              <dt>
                <Icon name="price" size={18} />
                {t.geography.avgPrice}
              </dt>
              <dd>
                <strong>{f.money(current.avg_price)}</strong>
                {Math.round(Math.abs(gap)) === 0
                  ? t.geography.equal
                  : fill(gap > 0 ? t.geography.above : t.geography.below, { pct: f.percent(Math.abs(gap), 0) })}
              </dd>
            </div>
          </dl>
          </div>
          <ul className="map-legend" aria-label={`${t.geography.legend}: ${metrics.find((m) => m.value === metric)?.label}`}>
            {ranges
              .map((range, step) => (
                <li key={step}>
                  <span className="map-swatch" data-step={step} aria-hidden="true" />
                  {range}
                </li>
              ))
              .reverse()}
          </ul>
          <StateMap
            label={t.geography.tableTitle}
            selected={current.state}
            onSelect={setChosen}
            values={Object.fromEntries(
              states.map((s) => [
                s.state,
                {
                  step: stepOf(metric === 'listings' ? s.count : s.avg_price, cuts),
                  rows: [
                    { name: t.geography.listings, value: f.number(s.count) },
                    { name: t.geography.avgPrice, value: f.money(s.avg_price) },
                  ],
                },
              ]),
            )}
          />
        </div>
        <TableDetails
          table={{
            caption: t.geography.tableTitle,
            columns: [t.geography.state, t.geography.listings, t.geography.avgPrice],
            numeric: [1, 2],
            rows: byCount.map((s) => [stateName(s.state), f.number(s.count), f.money(s.avg_price)]),
          }}
        />
      </Hero>
      <div className="panels">
        <Panel icon="ranking" title={fill(t.geography.topTitle, { pct: f.percent((topThree / total) * 100, 0) })} help={t.geography.topHelp}>
          <BarList
            label={t.geography.topHelp}
            items={byCount.slice(0, 10).map((s, i) => ({ mark: <StateShape code={s.state} />, label: stateName(s.state), value: s.count, display: f.number(s.count), highlight: i < 3 }))}
          />
        </Panel>
        <Panel icon="price" title={fill(t.geography.priceTitle, { high: stateName(highest.state), low: stateName(lowest.state) })} help={t.geography.priceHelp}>
          <BarList label={t.geography.priceHelp} items={[...byPrice.slice(0, 5), ...byPrice.slice(-5)].map(priceBar)} />
        </Panel>
      </div>
    </>
  );
}
