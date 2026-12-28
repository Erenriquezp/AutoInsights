import PipelineFlow from '../charts/PipelineFlow';
import { Headline, Hero } from '../components/Hero';
import { Icon } from '../components/Icon';
import { Panel } from '../components/Panel';
import { useI18n } from '../i18n/context';
import { CLEAN_LISTINGS, GOLD_TABLES, RAW_LISTINGS } from '../lib/facts';
import './AboutPage.css';

const REPO = 'https://github.com/Erenriquezp/AutoInsights';

export default function AboutPage() {
  const { t, f, fill } = useI18n();
  const { read, clean, normalize, aggregate } = t.about.stages;
  const rows = { raw: f.number(RAW_LISTINGS), kept: f.number(CLEAN_LISTINGS), dropped: f.number(RAW_LISTINGS - CLEAN_LISTINGS) };
  const stages = [
    { ...read, figure: rows.raw },
    { ...clean, figure: rows.kept },
    normalize,
    aggregate,
  ];
  const links = [
    { href: 'https://www.kaggle.com/datasets/austinreese/craigslist-carstrucks-data', label: t.about.dataset },
    { href: REPO, label: t.about.code },
    { href: `${REPO}/tree/main/docs`, label: t.about.docs },
    { href: 'https://erenriquezp-portfolio.vercel.app', label: t.about.portfolio },
  ];
  return (
    <>
      <Hero>
        <Headline template={t.about.headline} slots={{ raw: rows.raw }}>
          {t.about.intro}
        </Headline>
        <PipelineFlow
          read={RAW_LISTINGS}
          kept={CLEAN_LISTINGS}
          tables={GOLD_TABLES}
          dropped={fill(t.about.dropped, rows)}
          label={fill(t.about.flowLabel, rows)}
        />
        <ol className="stages">
          {stages.map((stage) => (
            <li key={stage.name}>
              <h2>{stage.name}</h2>
              <strong>{stage.figure}</strong>
              <p>{stage.body}</p>
            </li>
          ))}
        </ol>
      </Hero>
      <div className="panels">
        <Panel title={t.about.askTitle}>
          <ol className="path">
            {t.about.askSteps.map(([step, detail]) => (
              <li key={step}>
                {step}
                <span>{detail}</span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title={t.about.sourceTitle} help={t.about.source}>
          <ul className="links">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.label}
                  <Icon name="external" size={16} />
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <p className="page-note">{t.about.author}</p>
    </>
  );
}
