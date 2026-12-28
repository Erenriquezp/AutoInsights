import { Fragment, type ReactNode } from 'react';
import { splitTemplate } from '../lib/template';
import './glass.css';

/** The one large sheet of a page: its finding, and the drawing that shows it. */
export function Hero({ children }: { children: ReactNode }) {
  return <section className="hero">{children}</section>;
}

interface HeadlineProps {
  /** a translated sentence with slots: "A {from} car is listed for {gap} less than a {to}" */
  template: string;
  slots: Record<string, ReactNode>;
  /** what to do with the page, under the sentence */
  children?: ReactNode;
  /** a control for the whole page, to the right of that line */
  actions?: ReactNode;
}

/** The page's finding, as its heading. The words that can be changed are controls. */
export function Headline({ template, slots, children, actions }: HeadlineProps) {
  return (
    <header className="headline">
      <h1>
        {splitTemplate(template).map((part, i) => (
          <Fragment key={i}>{typeof part === 'string' ? part : slots[part.slot]}</Fragment>
        ))}
      </h1>
      {(children || actions) && (
        <div className="headline-under">
          <p>{children}</p>
          {actions}
        </div>
      )}
    </header>
  );
}

interface PickSelectProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A word of the headline that opens a list. The hidden copy of the word gives it its width. */
export function PickSelect<T extends string | number>({ label, value, options, onChange }: PickSelectProps<T>) {
  return (
    <span className="pick pick-select">
      <span aria-hidden="true">{options.find((o) => o.value === value)?.label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          const chosen = options.find((o) => String(o.value) === event.target.value);
          if (chosen) onChange(chosen.value);
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/** A word of the headline that opens something else: a search, for instance. */
export function PickButton({ id, label, onClick, children }: { id?: string; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" id={id} className="pick" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
