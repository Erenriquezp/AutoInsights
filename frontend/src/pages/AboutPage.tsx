import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import PipelineFlow from '../charts/PipelineFlow';
import { Headline, Hero } from '../components/Hero';
import { Icon, type IconName } from '../components/Icon';
import { Panel } from '../components/Panel';
import { BarList } from '../components/ui';
import { useI18n } from '../i18n/context';
import { sqlTokens } from '../lib/answer';
import { CLEAN_LISTINGS, GOLD_TABLES, RAW_LISTINGS } from '../lib/facts';
import './AboutPage.css';

const REPO = 'https://github.com/Erenriquezp/AutoInsights';

/** The listing the page follows. Made up, but the ETL turns this very model name into "f-150". */
const LISTING = { brand: 'ford', model: ['2016', 'f150', 'xlt', '4x4'], kept: 1, year: 2016, price: 24_500 };

/** A real answer of "Ask the data", drawn small. */
const ANSWER = {
  question: 'Which brands have the most listings?',
  sql: 'SELECT manufacturer, count FROM top_brands ORDER BY count DESC',
  rows: [
    { label: 'Ford', value: 60_812 },
    { label: 'Chevrolet', value: 45_845 },
    { label: 'Toyota', value: 30_389 },
  ],
};

export default function AboutPage() {
  const { t } = useI18n();
  const stack: { key: keyof typeof t.about.stack; icon: IconName; path: string }[] = [
    { key: 'processing', icon: 'engine', path: 'backend/spark/jobs' },
    { key: 'storage', icon: 'layers', path: 'docs/data-model.md' },
    { key: 'api', icon: 'database', path: 'backend' },
    { key: 'interface', icon: 'screen', path: 'frontend' },
    { key: 'infrastructure', icon: 'cloud', path: 'infra' },
  ];
  const links: { href: string; label: string; icon: IconName }[] = [
    { href: 'https://www.kaggle.com/datasets/austinreese/craigslist-carstrucks-data', label: t.about.dataset, icon: 'table' },
    { href: REPO, label: t.about.code, icon: 'code' },
    { href: `${REPO}/tree/main/docs`, label: t.about.docs, icon: 'book' },
    { href: 'https://erenriquezp-portfolio.vercel.app', label: t.about.portfolio, icon: 'briefcase' },
  ];
  return (
    <>
      <Journey />
      <div className="panels">
        <QuestionPath />
        <Panel icon="tools" span="wide" title={t.about.stackTitle} help={t.about.stackHelp}>
          <ul className="rows">
            {stack.map(({ key, icon, path }) => (
              <RowLink key={key} href={`${REPO}/tree/main/${path}`} icon={icon} detail={t.about.stack[key].body}>
                {t.about.stack[key].name}
              </RowLink>
            ))}
          </ul>
        </Panel>
        <Panel icon="person" span="narrow" title={t.about.sourceTitle} help={t.about.author}>
          <ul className="rows">
            {links.map(({ href, label, icon }) => (
              <RowLink key={href} href={href} icon={icon}>
                {label}
              </RowLink>
            ))}
          </ul>
        </Panel>
      </div>
      <p className="page-note">{t.about.source}</p>
    </>
  );
}

function RowLink({ href, icon, detail, children }: { href: string; icon: IconName; detail?: string; children: string }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noreferrer">
        <Icon name={icon} size={22} />
        <span>
          {children}
          {detail && <small>{detail}</small>}
        </span>
        <Icon name="external" size={16} />
      </a>
    </li>
  );
}

/* ---------------------------------------------------------------- one listing, four stages */

function Journey() {
  const { t, f, fill } = useI18n();
  const [stage, setStage] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const rows = { raw: f.number(RAW_LISTINGS), kept: f.number(CLEAN_LISTINGS), dropped: f.number(RAW_LISTINGS - CLEAN_LISTINGS) };
  const { read, clean, normalize, aggregate } = t.about.stages;
  const stages: { icon: IconName; name: string; figure: string; body: string; listing: ReactNode }[] = [
    { icon: 'read', ...read, listing: <Fields /> },
    { icon: 'clean', ...clean, listing: <Checks items={t.about.checks} /> },
    { icon: 'normalize', ...normalize, listing: <ModelName /> },
    { icon: 'layers', ...aggregate, listing: <Result /> },
  ];
  const now = stages[stage];

  // one stop for the keyboard; the arrows go from stage to stage
  function onKeyDown(event: KeyboardEvent) {
    const last = stages.length - 1;
    const next = { ArrowRight: Math.min(last, stage + 1), ArrowLeft: Math.max(0, stage - 1), Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setStage(next);
    tabs.current[next]?.focus();
  }

  return (
    <Hero>
      <Headline template={t.about.headline} slots={{}}>
        {t.about.intro}
      </Headline>
      <PipelineFlow
        read={RAW_LISTINGS}
        kept={CLEAN_LISTINGS}
        tables={GOLD_TABLES}
        dropped={fill(t.about.dropped, rows)}
        label={fill(t.about.flowLabel, rows)}
        stage={stage}
      />
      <div className="stage-tabs" role="tablist" aria-label={t.about.journey} onKeyDown={onKeyDown}>
        {stages.map((s, i) => (
          <button
            key={s.name}
            ref={(node) => {
              tabs.current[i] = node;
            }}
            type="button"
            role="tab"
            id={`stage-${i}`}
            aria-selected={i === stage}
            aria-controls="stage-panel"
            tabIndex={i === stage ? 0 : -1}
            onClick={() => setStage(i)}
          >
            <span className="disc">
              <Icon name={s.icon} size={22} />
            </span>
            {s.name}
          </button>
        ))}
      </div>
      <div className="stage" id="stage-panel" role="tabpanel" aria-labelledby={`stage-${stage}`}>
        <div>
          <h2>{fill(now.figure, rows)}</h2>
          <p>{fill(now.body, rows)}</p>
        </div>
        {/* the listing changes with the stage, so its drawing starts again */}
        <section key={stage} className="listing" aria-label={t.about.example}>
          <h3>{t.about.example}</h3>
          {now.listing}
        </section>
      </div>
    </Hero>
  );
}

function Fields() {
  const { t, f } = useI18n();
  const { fields } = t.about;
  return (
    <dl className="listing-fields">
      {[
        [fields.brand, LISTING.brand],
        [fields.model, LISTING.model.join(' ')],
        [fields.year, LISTING.year],
        [fields.price, f.money(LISTING.price)],
      ].map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Checks({ items }: { items: string[] }) {
  return (
    <ul className="checks">
      {items.map((item) => (
        <li key={item}>
          <Icon name="check" size={18} />
          {item}
        </li>
      ))}
    </ul>
  );
}

function ModelName() {
  const { t } = useI18n();
  const extra = LISTING.model.filter((_, i) => i !== LISTING.kept);
  return (
    <div className="model-name">
      <p aria-hidden="true">
        {LISTING.model.map((word, i) => (i === LISTING.kept ? <mark key={word}>{word}</mark> : <s key={word}>{word}</s>))}
      </p>
      <p className="visually-hidden">
        {LISTING.model.join(' ')}. {t.about.extra} {extra.join(', ')}.
      </p>
      <Icon name="send" size={22} />
      <strong>F-150</strong>
    </div>
  );
}

function Result() {
  const { t } = useI18n();
  return (
    <>
      <p>{t.about.result}</p>
      <Link className="button button-secondary" to="/vehicle?brand=ford&model=f-150&from=2016&to=2021">
        <Icon name="overview" size={18} />
        {t.about.seeCurve}
      </Link>
    </>
  );
}

/* ---------------------------------------------------------------- from a question to an answer */

function QuestionPath() {
  const { t, f } = useI18n();
  const { question, sql, guard, answer } = t.about.askSteps;
  const steps: { icon: IconName; name: string; body: string; drawing: ReactNode }[] = [
    { icon: 'person', ...question, drawing: <q className="path-question">{t.ask.exampleLabels[ANSWER.question] ?? ANSWER.question}</q> },
    {
      icon: 'code',
      ...sql,
      drawing: (
        <pre className="sql">
          <code>{sqlTokens(ANSWER.sql).map((token, i) => (token.keyword ? <b key={i}>{token.text}</b> : token.text))}</code>
        </pre>
      ),
    },
    { icon: 'shield', ...guard, drawing: <Checks items={guard.checks} /> },
    {
      icon: 'bars',
      ...answer,
      drawing: <BarList label={t.ask.answer} items={ANSWER.rows.map((r, i) => ({ ...r, display: f.number(r.value), highlight: i === 0 }))} />,
    },
  ];
  return (
    <Panel icon="ask" span="full" title={t.about.askTitle} help={t.about.askHelp}>
      <ol className="path">
        {steps.map((step) => (
          <li key={step.name}>
            <span className="disc">
              <Icon name={step.icon} size={22} />
            </span>
            <h3>{step.name}</h3>
            <p>{step.body}</p>
            <div className="path-drawing">{step.drawing}</div>
          </li>
        ))}
      </ol>
      <Link className="button button-secondary path-try" to="/ask">
        <Icon name="ask" size={18} />
        {t.about.tryIt}
      </Link>
    </Panel>
  );
}
