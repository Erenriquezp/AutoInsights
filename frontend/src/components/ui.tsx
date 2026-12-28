import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ApiError } from '../lib/api';
import { useI18n } from '../i18n/context';
import { Icon, type IconName } from './Icon';
import './ui.css';

/* ---------------------------------------------------------------- button */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one action of a page. secondary: everything else. */
  variant?: 'primary' | 'secondary';
  icon?: IconName;
}

export function Button({ variant = 'secondary', icon, className = '', type = 'button', children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={`button button-${variant} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- toggle */

/** Two or three ways to see the same thing. Neutral on purpose: amber is for the data point chosen. */
export function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; icon: IconName }[]; onChange: (value: T) => void }) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          <Icon name={o.icon} size={18} />
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- table */

export interface TableData {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
  /** columns aligned right (numbers) */
  numeric?: number[];
}

export function DataTable({ caption, columns, rows, numeric = [] }: TableData) {
  // a box that scrolls by itself, so it has to be reachable with the keyboard
  return (
    <div className="table-region" tabIndex={0} role="region" aria-label={caption}>
      <table className="data-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c} scope="col" className={numeric.includes(i) ? 'num' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => (
                <td key={i} className={numeric.includes(i) ? 'num' : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------------- ranked bars */

export interface BarItem {
  label: string;
  value: number;
  display: string;
  highlight?: boolean;
  /** a line above it: a second group starts here */
  apart?: boolean;
  /** a small picture of it, before its name */
  mark?: ReactNode;
}

export function BarList({ items, label }: { items: BarItem[]; label: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ol className="bar-list" aria-label={label}>
      {items.map((item, i) => (
        // two rows of a query can carry the same name
        <li key={`${item.label}-${i}`} className={[item.highlight && 'is-highlight', item.apart && 'is-apart'].filter(Boolean).join(' ') || undefined}>
          <span className="bar-label">
            {item.mark}
            {item.label}
          </span>
          <span className="bar-track" aria-hidden="true">
            <span className="bar-fill" style={{ width: `${Math.max(1, (item.value / max) * 100)}%` }} />
          </span>
          <span className="bar-value">{item.display}</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------------------------------------------------------------- chart tooltip */

export interface TooltipRow {
  name: string;
  value: string;
  /** the series' color, drawn as a short stroke before the name (two or more series) */
  swatch?: string;
  dashed?: boolean;
}

/** The floating readout of a chart: what the mark is, then its numbers. */
export function ChartTooltip({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{title}</p>
      <dl>
        {rows.map((row) => (
          <div key={row.name}>
            <dt>
              {row.swatch && <span className={row.dashed ? 'chart-key is-dashed' : 'chart-key'} style={{ color: row.swatch }} aria-hidden="true" />}
              {row.name}
            </dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ---------------------------------------------------------------- loading and error */

export function Loading({ height = 200 }: { height?: number }) {
  const { t } = useI18n();
  return (
    <div className="state state-loading" style={{ minHeight: `${height / 16}rem` }} role="status">
      <span className="visually-hidden">{t.states.loading}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, height = 200 }: { error: unknown; onRetry?: () => void; height?: number }) {
  const { t } = useI18n();
  const network = error instanceof ApiError && error.code === 'network';
  return (
    <div className="state state-error" style={{ minHeight: `${height / 16}rem` }} role="alert">
      <p>{network ? t.states.errorNetwork : t.states.error}</p>
      {onRetry && <Button onClick={onRetry}>{t.states.retry}</Button>}
    </div>
  );
}
