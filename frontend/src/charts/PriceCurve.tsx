import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChartTooltip } from '../components/ui';
import { useI18n } from '../i18n/context';
import { moveYear, type YearPair, type YearPoint } from '../lib/curve';
import { niceScale } from '../lib/stats';
import { useSize } from '../lib/useSize';
import './PriceCurve.css';

export interface CurveSeries {
  name: string;
  /** a shorter name, printed where the line ends */
  short: string;
  /** the model years to draw, oldest first */
  points: YearPoint[];
}

interface PriceCurveProps {
  /** what the drawing shows, for a screen reader */
  label: string;
  /** one series, or two to compare */
  series: CurveSeries[];
  /** the years the handles can stop at, oldest first */
  selectable: number[];
  /** the two years compared; null when there is nothing to compare */
  years: YearPair | null;
  /** while a handle moves */
  onMove: (years: YearPair) => void;
  /** when it is let go */
  onCommit: (years: YearPair) => void;
}

type End = 'from' | 'to';

const ENDS: End[] = ['from', 'to'];
const SERIES_COLORS = ['var(--series-a)', 'var(--series-b)'];
const TOP = 34;
const AXIS = 30;
/** Height of the strip that counts the listings of each year (one series only). */
const STRIP = 34;

/** Where things go: from model years and prices to pixels. */
interface Frame {
  x: (year: number) => number;
  y: (price: number) => number;
  /** the zero line of the prices */
  base: number;
  left: number;
  /** where the plot ends; the names and the difference are printed after it */
  edge: number;
  height: number;
  barWidth: number;
  phone: boolean;
}

const lineOf = (frame: Frame, points: YearPoint[]) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${frame.x(p.year).toFixed(1)} ${frame.y(p.price).toFixed(1)}`).join('');

const areaOf = (frame: Frame, points: YearPoint[]) =>
  points.length ? `${lineOf(frame, points)}L${frame.x(points[points.length - 1].year)} ${frame.base}L${frame.x(points[0].year)} ${frame.base}Z` : '';

const priceAt = (series: CurveSeries, year: number) => series.points.find((p) => p.year === year)?.price ?? 0;

/**
 * Average asking price by model year, with two years to drag along it. The handles are sliders:
 * arrows, Page Up / Down, Home and End move them, and they never cross.
 */
export default function PriceCurve({ label, series, selectable, years, onMove, onCommit }: PriceCurveProps) {
  const { t, f } = useI18n();
  const gradient = useId();
  const { ref: box, width, height } = useSize<HTMLDivElement>();
  const knobs = useRef<Record<End, HTMLSpanElement | null>>({ from: null, to: null });
  // the drag in progress: which end, and the pair it started from and has now
  const drag = useRef<{ end: End; start: YearPair; now: YearPair } | null>(null);
  const [held, setHeld] = useState<End | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const two = series.length > 1;
  const phone = width < 560;
  const all = series.flatMap((s) => s.points);
  const drawnYears = [...new Set(all.map((p) => p.year))].sort((a, b) => a - b);
  const first = drawnYears[0] ?? 0;
  const last = drawnYears[drawnYears.length - 1] ?? 0;
  const span = Math.max(1, last - first);
  const scale = niceScale(Math.max(0, ...all.map((p) => p.price)));

  const left = Math.max(40, Math.max(...scale.ticks.map((v) => f.compactMoney(v).length)) * 8 + 12);
  const right = phone ? 62 : two ? 120 : 104;
  const base = height - AXIS - (two ? 0 : STRIP + 14);
  const x = (year: number) => (first === last ? left + (width - left - right) / 2 : left + ((year - first) / span) * (width - left - right));
  const y = (price: number) => base - (price / scale.max) * (base - TOP);
  const frame: Frame = { x, y, base, left, edge: width - right, height, barWidth: Math.max(3, ((width - left - right) / span) * 0.42), phone };

  const every = phone ? (span > 14 ? 10 : 5) : span > 14 ? 5 : 2;
  const yearTicks: number[] = [];
  for (let year = Math.ceil(first / every) * every; year <= last; year += every) yearTicks.push(year);

  /* ------------------------------------------------------------ moving the years */

  function yearUnder(event: PointerEvent): number {
    const bounds = event.currentTarget.getBoundingClientRect();
    return Math.round(first + ((event.clientX - bounds.left - left) / (width - left - right)) * span);
  }

  function dragTo(year: number) {
    if (!drag.current) return;
    const next = moveYear(selectable, drag.current.now, drag.current.end, year);
    if (next.join() === drag.current.now.join()) return;
    drag.current.now = next;
    onMove(next);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!years || event.button !== 0) return;
    const year = yearUnder(event);
    const onKnob = ENDS.find((end) => knobs.current[end]?.contains(event.target as Node));
    const end = onKnob ?? (Math.abs(year - years[0]) <= Math.abs(year - years[1]) ? 'from' : 'to');
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { end, start: years, now: years };
    setHeld(end);
    setHovered(null);
    knobs.current[end]?.focus({ preventScroll: true });
    // a finger may be starting to scroll: its year moves once it goes sideways, or on a tap
    if (event.pointerType !== 'touch' && !onKnob) dragTo(year);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current) {
      dragTo(yearUnder(event));
      return;
    }
    if (event.pointerType === 'touch') return;
    const year = yearUnder(event);
    setHovered(drawnYears.length ? drawnYears.reduce((a, b) => (Math.abs(b - year) < Math.abs(a - year) ? b : a)) : null);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    if (!drag.current) return;
    if (!cancelled && event.pointerType === 'touch') dragTo(yearUnder(event));
    const { start, now } = drag.current;
    drag.current = null;
    setHeld(null);
    // the browser took the gesture to scroll the page: leave the years as they were
    if (cancelled) onMove(start);
    else if (now.join() !== start.join()) onCommit(now);
  }

  // keys move the years at once; the URL is written when the key is let go
  const typed = useRef<YearPair | null>(null);
  function onKeyDown(event: KeyboardEvent, end: End) {
    if (!years) return;
    const now = years[end === 'from' ? 0 : 1];
    const at = selectable.indexOf(now);
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5, Home: -Infinity, End: Infinity };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const year = selectable[Math.min(selectable.length - 1, Math.max(0, at + step))];
    const next = moveYear(selectable, years, end, year);
    if (next.join() === years.join()) return;
    typed.current = next;
    onMove(next);
  }
  function commitTyped() {
    if (typed.current) onCommit(typed.current);
    typed.current = null;
  }

  /* ------------------------------------------------------------ the drawing */

  const main = series[0];
  const color = (i: number) => (two ? SERIES_COLORS[i] : 'var(--data)');
  const ready = width > 0;

  const ends = series
    .filter((s) => s.points.length > 0)
    .map((s) => {
      const end = s.points[s.points.length - 1];
      return { name: s.short, x: x(end.year), y: y(end.price) };
    });
  // names of lines that finish close together are moved apart
  if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 20) {
    const upper = ends[0].y <= ends[1].y ? 0 : 1;
    const middle = (ends[0].y + ends[1].y) / 2;
    ends[upper].y = middle - 10;
    ends[1 - upper].y = middle + 10;
  }

  return (
    <div className="curve">
      {two && (
        <ul className="chart-legend">
          {series.map((s, i) => (
            <li key={s.name}>
              <span className={i ? 'chart-key is-dashed' : 'chart-key'} style={{ color: color(i) }} aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div
        ref={box}
        className="curve-plot"
        data-active={years !== null}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endDrag(event, false)}
        onPointerCancel={(event) => endDrag(event, true)}
        onPointerLeave={() => setHovered(null)}
        // keeps the focus on the handle and does not start a text selection
        onMouseDown={(event) => event.preventDefault()}
      >
        {ready && (
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--data)" stopOpacity="0.42" />
                <stop offset="1" stopColor="var(--data)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {scale.ticks.map((v) => (
              <g key={v}>
                <path d={`M${left} ${y(v)}H${width - right}`} stroke={v ? 'var(--data-grid)' : 'rgb(255 255 255 / 0.16)'} />
                <text x={left - 10} y={y(v) + 5} textAnchor="end">
                  {f.compactMoney(v)}
                </text>
              </g>
            ))}
            {yearTicks.map((year) => (
              <text key={year} x={x(year)} y={height - 6} textAnchor="middle">
                {year}
              </text>
            ))}

            {!two && <OneSeries frame={frame} series={main} years={years} gradient={gradient} />}
            {two &&
              series.map((s, i) => (
                <path key={s.name} d={lineOf(frame, s.points)} fill="none" stroke={color(i)} strokeWidth="3" strokeLinejoin="round" strokeDasharray={i ? '7 5' : undefined} />
              ))}
            {two && years && years.map((year) => <TwoPrices key={year} frame={frame} series={series} year={year} />)}
            {two &&
              !phone &&
              ends.map((end) => (
                <text key={end.name} className="curve-name" x={end.x + 14} y={end.y + 5}>
                  {end.name}
                </text>
              ))}
            {hovered !== null && !held && (
              <g>
                <path d={`M${x(hovered)} ${TOP}V${base}`} stroke="var(--ink-3)" strokeDasharray="3 3" />
                {series.map((s, i) =>
                  s.points.some((p) => p.year === hovered) ? (
                    <circle key={s.name} cx={x(hovered)} cy={y(priceAt(s, hovered))} r="5" fill={color(i)} stroke="var(--surface-ring)" strokeWidth="2" />
                  ) : null,
                )}
              </g>
            )}
          </svg>
        )}

        {ready &&
          years &&
          ENDS.map((end, i) => {
            const year = years[i];
            const at = selectable.indexOf(years[1 - i]);
            const reach = end === 'from' ? [selectable[0], selectable[at - 1]] : [selectable[at + 1], selectable[selectable.length - 1]];
            return (
              <span
                key={end}
                ref={(node) => {
                  knobs.current[end] = node;
                }}
                className="curve-knob"
                role="slider"
                tabIndex={0}
                data-held={held === end}
                aria-label={end === 'from' ? t.curve.from : t.curve.to}
                aria-valuemin={reach[0]}
                aria-valuemax={reach[1]}
                aria-valuenow={year}
                aria-valuetext={`${year}: ${series.map((s) => (two ? `${s.name} ` : '') + f.money(priceAt(s, year))).join(', ')}`}
                style={{ left: x(year), top: two ? TOP - 14 : y(priceAt(main, year)) }}
                onKeyDown={(event) => onKeyDown(event, end)}
                onKeyUp={commitTyped}
                onBlur={commitTyped}
              />
            );
          })}

        {ready && hovered !== null && !held && (
          <div className="curve-tip" style={x(hovered) < width / 2 ? { left: x(hovered) + 16 } : { right: width - x(hovered) + 16 }}>
            <ChartTooltip title={`${t.overview.year} ${hovered}`} rows={tipRows(hovered)} />
          </div>
        )}
      </div>
    </div>
  );

  function tipRows(year: number) {
    if (two) {
      return series.flatMap((s, i) => {
        const point = s.points.find((p) => p.year === year);
        return point ? [{ name: s.name, value: f.money(point.price), swatch: color(i), dashed: i > 0 }] : [];
      });
    }
    const point = main.points.find((p) => p.year === year);
    return point
      ? [
          { name: t.overview.price, value: f.money(point.price) },
          { name: t.overview.volume, value: f.number(point.count) },
        ]
      : [];
  }
}

/* ---------------------------------------------------------------- one vehicle, or the market */

function OneSeries({ frame, series, years, gradient }: { frame: Frame; series: CurveSeries; years: YearPair | null; gradient: string }) {
  const { x, y, base, height, barWidth } = frame;
  const { points } = series;
  const most = Math.max(1, ...points.map((p) => p.count));
  const between = years ? points.filter((p) => p.year >= years[0] && p.year <= years[1]) : [];
  return (
    <>
      {points.map((p) => {
        const tall = Math.max(1, (p.count / most) * STRIP);
        return (
          <rect
            key={p.year}
            x={x(p.year) - barWidth / 2}
            y={height - AXIS + 4 - tall}
            width={barWidth}
            height={tall}
            rx="1.5"
            fill={years?.includes(p.year) ? 'var(--data-rest)' : 'var(--data-quiet)'}
          />
        );
      })}
      <path d={areaOf(frame, points)} fill="var(--data)" fillOpacity="0.05" />
      <path className="curve-late" d={areaOf(frame, between)} fill={`url(#${gradient})`} />
      <path className="curve-trace" pathLength="1" d={lineOf(frame, points)} fill="none" stroke="var(--data-rest)" strokeWidth="2" strokeLinejoin="round" />
      {/* a single model year has no line: it is a point */}
      {points.length === 1 && <circle cx={x(points[0].year)} cy={y(points[0].price)} r="5" fill="var(--data)" />}
      <g className="curve-late" fill="none" stroke="var(--data)" strokeLinejoin="round" strokeLinecap="round">
        <path d={lineOf(frame, between)} strokeWidth="14" strokeOpacity="0.16" />
        <path d={lineOf(frame, between)} strokeWidth="3.5" />
      </g>
      {years && <Difference frame={frame} series={series} years={years} />}
      <path d={`M${frame.left} ${base}H${frame.edge}`} stroke="rgb(255 255 255 / 0.16)" />
    </>
  );
}

/** The two prices and the distance between them, measured at the newer year. */
function Difference({ frame, series, years }: { frame: Frame; series: CurveSeries; years: YearPair }) {
  const { f } = useI18n();
  const [older, newer] = years.map((year) => priceAt(series, year));
  const [xa, xb] = years.map(frame.x);
  const [ya, yb] = [frame.y(older), frame.y(newer)];
  // too close to print both above the line: the newer one goes to its right
  const close = xb - xa < 84 && Math.abs(ya - yb) < 26;
  const atLeft = xa < frame.left + 70;
  const falls = newer < older;
  // from the rounded prices: the three figures on screen must add up
  const difference = Math.abs(Math.round(newer) - Math.round(older));
  return (
    <g className="curve-late">
      <path d={`M${xa} ${ya}H${xb}`} stroke="var(--ink-3)" strokeDasharray="2 5" />
      <path d={`M${xb} ${ya}V${yb}`} stroke="var(--accent)" strokeWidth="2" />
      <text className="curve-value" x={atLeft ? xa + 6 : xa - 4} y={ya - 18} textAnchor={atLeft ? 'start' : 'end'}>
        {f.money(older)}
      </text>
      <text className="curve-value" x={close ? xb + 14 : xb} y={close ? yb + 5 : yb - 18} textAnchor={close || falls ? 'start' : 'end'}>
        {f.money(newer)}
      </text>
      {Math.abs(ya - yb) > 34 && (
        <text className="curve-difference" x={xb + 12} y={(ya + yb) / 2 + 5}>
          {falls ? '+' : '−'}
          {frame.phone ? f.compactMoney(difference) : f.money(difference)}
        </text>
      )}
    </g>
  );
}

/* ---------------------------------------------------------------- two vehicles */

/** What both ask for one model year: the higher price above its point, the lower one below. */
function TwoPrices({ frame, series, year }: { frame: Frame; series: CurveSeries[]; year: number }) {
  const { f } = useI18n();
  const prices = series.map((s) => priceAt(s, year));
  const higher = prices[0] >= prices[1] ? 0 : 1;
  const x = frame.x(year);
  return (
    <g>
      <path d={`M${x} ${TOP - 14}V${frame.base}`} stroke="var(--accent)" strokeOpacity="0.7" />
      {prices.map((price, i) => (
        <g key={i}>
          <circle cx={x} cy={frame.y(price)} r="5" fill={SERIES_COLORS[i]} stroke="var(--surface-ring)" strokeWidth="2" />
          <text className="curve-value" x={i === higher ? x - 10 : x + 14} y={frame.y(price) + (i === higher ? -10 : 25)} textAnchor={i === higher ? 'end' : 'start'}>
            {f.money(price)}
          </text>
        </g>
      ))}
    </g>
  );
}
