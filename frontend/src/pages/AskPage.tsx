import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { StateShape } from '../charts/StateShape';
import { STATE_NAMES } from '../charts/usStates';
import { Hero } from '../components/Hero';
import { Icon, type IconName } from '../components/Icon';
import { Panel } from '../components/Panel';
import { BarList, Button, DataTable, Loading } from '../components/ui';
import { useI18n, type I18n } from '../i18n/context';
import type { Messages } from '../i18n/en';
import { answerPoints, findingOf, sqlTokens, type Cell } from '../lib/answer';
import { api, ApiError } from '../lib/api';
import { brandName, modelName, type Formatters } from '../lib/format';
import type { AskAnswer } from '../lib/types';
import { useApi } from '../lib/useApi';
import './AskPage.css';

const LinesChart = lazy(() => import('../charts/LinesChart'));

/** How the known examples are answered. Any other question may be answered in any way. */
const EXAMPLE_ICONS: Record<string, IconName> = {
  'What is the average price per model year?': 'overview',
  'What is the median price of a Toyota Camry?': 'number',
};
const KIND_ICONS: Record<AskAnswer['chart']['type'], IconName> = { bar: 'bars', line: 'overview', number: 'number', table: 'table' };

/** The API refuses longer questions. */
const MAX_LENGTH = 300;

type Status = { kind: 'idle' } | { kind: 'asking' } | { kind: 'answer'; answer: AskAnswer } | { kind: 'error'; message: string };

function errorMessage(error: unknown, t: Messages): string {
  if (!(error instanceof ApiError)) return t.ask.errors.generic;
  if (error.code.startsWith('rejected_')) return t.ask.errors.rejected;
  const known = t.ask.errors as Record<string, string>;
  return known[error.code] ?? (error.status === 422 ? t.ask.tooShort : t.ask.errors.generic);
}

const isYear = (column: string) => /(^|_)year$/.test(column) && !/price/.test(column);

/** A column's name as people say it: the known ones are translated, the rest lose their underscores. */
function columnTitle(column: string, t: Messages): string {
  const known = t.ask.columns[column];
  if (known) return known;
  const words = column.replace(/_/g, ' ').trim();
  return words ? words[0].toUpperCase() + words.slice(1) : column;
}

/**
 * How to show a cell, decided by its column: the query returns raw values ("ford", 7990, "ca"),
 * the same ones the rest of the dashboard formats.
 */
function cellFormatter(column: string, t: Messages, f: Formatters): (value: Cell) => string {
  const text = (format: (v: string) => string) => (value: Cell) => (value === null ? '—' : format(String(value)));
  if (column === 'manufacturer') return text(brandName);
  if (column === 'model') return text(modelName);
  if (column === 'state') return text((v) => STATE_NAMES[v] ?? v.toUpperCase());
  if (column === 'condition') return text((v) => t.conditions[v] ?? v);
  // a year is a name, not a quantity: no thousands separator
  if (isYear(column)) return text((v) => v);
  if (/price/.test(column)) return (value) => (typeof value === 'number' ? f.money(Math.round(value)) : (value ?? '—'));
  return (value) => (typeof value === 'number' ? f.number(Number.isInteger(value) ? value : Math.round(value * 100) / 100) : (value ?? '—'));
}

const TOPICS = [
  { key: 'brands', icon: 'ranking' },
  { key: 'models', icon: 'vehicle' },
  { key: 'years', icon: 'overview' },
  { key: 'states', icon: 'geography' },
  { key: 'condition', icon: 'condition' },
  { key: 'mileage', icon: 'mileage' },
] as const;

/** What there is to ask about, while there is no answer to show. */
function Topics() {
  const { t } = useI18n();
  return (
    <div className="panels">
      <Panel icon="database" span="full" title={t.ask.topicsTitle} help={t.ask.topicsHelp}>
        <ul className="topics">
          {TOPICS.map(({ key, icon }) => (
            <li key={key}>
              <Icon name={icon} size={24} />
              <span>
                {t.ask.topics[key].name}
                <small>{t.ask.topics[key].body}</small>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/** What the answer says, when its rows allow saying it. */
function titleOf(answer: AskAnswer, t: Messages, f: Formatters, fill: I18n['fill']): string {
  const { columns, chart } = answer;
  const finding = findingOf(answer);
  const show = (name: string | null, value: Cell) => cellFormatter(name ?? '', t, f)(value);
  if (finding.kind === 'leads') return fill(t.ask.leads, { name: show(chart.x, finding.name), value: show(chart.y, finding.value) });
  if (finding.kind === 'change')
    return fill(t.ask.change, {
      from: show(chart.x, finding.from),
      start: show(chart.y, finding.start),
      to: show(chart.x, finding.to),
      end: show(chart.y, finding.end),
    });
  return chart.type === 'number' ? columnTitle(chart.y ?? columns[0], t) : t.ask.answer;
}

export default function AskPage() {
  const { t, f, fill } = useI18n();
  const examples = useApi(api.askExamples, []);
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const asking = status.kind === 'asking';
  const failed = status.kind === 'error';

  // `shown` is what the box displays; `text` is what is sent (an example goes out in its
  // original English, which the offline model also understands)
  async function ask(text: string, shown = text) {
    // one question at a time: each one spends the free quota
    if (asking) return;
    const q = text.trim();
    if (q.length < 3) {
      setStatus({ kind: 'error', message: t.ask.tooShort });
      return;
    }
    setQuestion(shown.trim());
    setAsked(q);
    setStatus({ kind: 'asking' });
    try {
      setStatus({ kind: 'answer', answer: await api.ask(q) });
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error, t) });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  // Enter asks, Shift+Enter breaks the line; while an accent is being composed it does neither
  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void ask(question);
  }

  return (
    <>
      <Hero>
        <h1 className="visually-hidden">{t.pages.ask.title}</h1>
        <form onSubmit={submit} className="question">
          {/* the hidden copy of the text gives the box its height */}
          <span className="question-box" data-text={`${question || t.ask.placeholder} `}>
            <textarea
              rows={1}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={onKey}
              placeholder={t.ask.placeholder}
              maxLength={MAX_LENGTH}
              aria-label={t.ask.label}
              aria-invalid={failed}
              aria-describedby={failed ? 'ask-error' : 'ask-notice'}
              enterKeyHint="send"
            />
          </span>
          {/* it stays enabled while it asks, so the keyboard does not lose its place */}
          <Button type="submit" variant="primary" aria-disabled={asking}>
            {asking ? t.ask.asking : t.ask.submit}
            <Icon name="send" size={18} />
          </Button>
        </form>
        {failed && (
          <p id="ask-error" className="hero-problem" role="alert">
            {status.message}
          </p>
        )}
        {examples.status === 'ready' && examples.data.length > 0 && (
          <ul className="examples" aria-label={t.ask.examples}>
            {examples.data.map((example) => {
              const label = t.ask.exampleLabels[example] ?? example;
              return (
                <li key={example}>
                  <button type="button" aria-pressed={asked === example} onClick={() => void ask(example, label)}>
                    <Icon name={EXAMPLE_ICONS[example] ?? 'bars'} size={18} />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p id="ask-notice" className="ask-notice">
          <Icon name="about" size={18} />
          {t.ask.notice}
        </p>
      </Hero>

      {/* read out when it changes: the finding, not every row. Always here, or it would not be heard */}
      <p className="visually-hidden" role="status">
        {asking ? t.ask.asking : status.kind === 'answer' ? titleOf(status.answer, t, f, fill) : ''}
      </p>
      {(status.kind === 'idle' || failed) && <Topics />}
      {asking && (
        <div className="panels answer">
          {[0, 1].map((i) => (
            <div key={i} className="panel">
              <Loading height={320} />
            </div>
          ))}
        </div>
      )}
      {status.kind === 'answer' && <Answer answer={status.answer} />}
    </>
  );
}

function Answer({ answer }: { answer: AskAnswer }) {
  const { t, f, fill } = useI18n();
  const { columns, rows, chart } = answer;
  const titles = columns.map((c) => columnTitle(c, t));
  const formats = columns.map((c) => cellFormatter(c, t, f));
  const [xi, yi] = [chart.x, chart.y].map((name, i) => Math.max(0, name ? columns.indexOf(name) : i));
  const [showX, showY] = [formats[xi], formats[yi]];
  const leads = findingOf(answer).kind === 'leads';
  const points = answerPoints(answer);
  const count = rows.length === 1 ? t.ask.rowsOne : fill(t.ask.rows, { count: f.number(rows.length) });
  const title = titleOf(answer, t, f, fill);
  const table = {
    caption: title,
    columns: titles,
    rows: rows.map((r) => r.map((cell, i) => formats[i](cell))),
    numeric: columns.map((_, i) => i).filter((i) => typeof rows[0]?.[i] === 'number' && !isYear(columns[i])),
  };

  let body;
  if (rows.length === 0) body = <p>{t.ask.emptyAnswer}</p>;
  else if (chart.type === 'number') body = <p className="answer-number">{showY(rows[0][yi])}</p>;
  else if (chart.type === 'bar' && points.length > 0)
    body = (
      <BarList
        label={title}
        items={points.map((p, i) => ({ mark: columns[xi] === 'state' && <StateShape code={String(p.x)} />, label: showX(p.x), value: p.y, display: showY(p.y), highlight: leads && i === 0 }))}
      />
    );
  else if (chart.type === 'line' && points.length > 1)
    body = (
      <Suspense fallback={<Loading height={300} />}>
        <LinesChart
          label={title}
          series={[{ name: titles[yi], points: points.map((p) => ({ x: Number(p.x), y: p.y })) }]}
          titleFor={(x) => `${titles[xi]} ${x}`}
          formatX={String}
          formatValue={showY}
          formatAxis={/price/.test(columns[yi]) ? f.compactMoney : f.number}
          height={300}
        />
      </Suspense>
    );
  else body = <DataTable {...table} />;

  const drawn = body.type !== DataTable && chart.type !== 'number' && rows.length > 0;
  return (
    <div className="panels answer">
      <Panel icon={KIND_ICONS[chart.type]} title={title} help={rows.length > 0 && chart.type !== 'number' ? count : undefined} table={drawn ? table : undefined}>
        {body}
      </Panel>
      <Query answer={answer} />
    </div>
  );
}

/** The query that produced the answer, always in view: it is what makes the answer checkable. */
function Query({ answer }: { answer: AskAnswer }) {
  const { t, fill } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(answer.sql);
      setCopied(true);
      // "Copied" is a confirmation, not a state: it goes back after a moment
      timer.current = window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Panel icon="code" title={t.ask.sqlTitle} help={t.ask.sqlHelp}>
      <pre className="sql">
        <code>{sqlTokens(answer.sql).map((token, i) => (token.keyword ? <b key={i}>{token.text}</b> : token.text))}</code>
      </pre>
      <Button className="sql-copy" icon={copied ? 'check' : 'copy'} onClick={() => void copy()}>
        <span aria-live="polite">{copied ? t.ask.copied : t.ask.copy}</span>
      </Button>
      <ul className="sql-facts">
        <li>
          <Icon name="shield" size={18} />
          {t.ask.guardReadOnly}
        </li>
        <li>
          <Icon name="clock" size={18} />
          {t.ask.guardLimits}
        </li>
        <li>
          <Icon name="engine" size={18} />
          {fill(t.ask.provider, {
            provider: answer.provider === 'fake' ? t.ask.providerFake : `${t.ask.providerNames[answer.provider] ?? answer.provider} (${answer.model})`,
          })}
        </li>
      </ul>
    </Panel>
  );
}
