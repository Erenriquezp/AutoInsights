import { useI18n } from '../i18n/context';

/** The heading of a page that does not open with a finding of its own yet. */
export function PageIntro({ page }: { page: 'vehicle' | 'geography' | 'ask' | 'about' }) {
  const { t } = useI18n();
  return (
    <header className="page-intro">
      <h1>{t.pages[page].title}</h1>
      <p>{t.pages[page].subtitle}</p>
    </header>
  );
}
