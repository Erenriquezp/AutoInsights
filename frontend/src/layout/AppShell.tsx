import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Icon, Logo, type IconName } from '../components/Icon';
import { useI18n } from '../i18n/context';
import type { Lang } from '../lib/format';
import { useMediaQuery } from '../lib/useMediaQuery';
import './AppShell.css';

const PAGES = [
  { key: 'overview', path: '/', icon: 'overview' },
  { key: 'vehicle', path: '/vehicle', icon: 'vehicle' },
  { key: 'geography', path: '/geography', icon: 'geography' },
  { key: 'ask', path: '/ask', icon: 'ask' },
  { key: 'about', path: '/about', icon: 'about' },
] as const satisfies readonly { key: string; path: string; icon: IconName }[];

type PageKey = (typeof PAGES)[number]['key'];

const LANGS: Lang[] = ['en', 'es'];

/** Saved only when the visitor opens or folds the menu: until then it starts folded. */
const MENU_KEY = 'autoinsights.menu';

function readMenuOpen(): boolean {
  try {
    return localStorage.getItem(MENU_KEY) === 'open';
  } catch {
    return false;
  }
}

function pageForPath(pathname: string): PageKey {
  return PAGES.find((p) => p.path !== '/' && pathname.startsWith(p.path))?.key ?? 'overview';
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(readMenuOpen);
  // no room for labels beside the page: always folded, and nothing to unfold
  const narrow = useMediaQuery('(max-width: 1000px)');
  const slim = narrow || !menuOpen;
  const page = pageForPath(location.pathname);
  const title = t.pages[page].title;

  useEffect(() => {
    document.title = `${title} – ${t.app.name}`;
  }, [title, t.app.name]);

  // A new page starts at its top, with keyboard focus on the content: the next Tab goes into
  // the page instead of back through the menu. Not on first load, where focus is the browser's.
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('content')?.focus({ preventScroll: true });
  }, [location.pathname]);

  function toggleMenu() {
    const next = !menuOpen;
    setMenuOpen(next);
    try {
      localStorage.setItem(MENU_KEY, next ? 'open' : 'folded');
    } catch {
      // not persisted; still works for this visit
    }
  }

  const foldLabel = menuOpen ? t.app.collapse : t.app.expand;

  return (
    <div className="shell" data-slim={slim}>
      <div className="ambient" data-page={page} aria-hidden="true" />
      <a className="skip-link" href="#content">
        {t.app.skip}
      </a>

      <aside className="menu" aria-label={t.app.nav}>
        <div className="menu-brand">
          <Logo />
          <span className="menu-name">{t.app.name}</span>
        </div>
        <nav aria-label={t.app.nav}>
          <ul>
            {PAGES.map((p) => (
              <li key={p.key}>
                <NavLink to={p.path} end={p.path === '/'} className="menu-item">
                  <Icon name={p.icon} size={21} />
                  <span className="menu-label">{t.pages[p.key].nav}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="menu-foot">
          <p className="menu-tagline">{t.app.tagline}</p>
          <div className="menu-lang" role="group" aria-label={t.app.language}>
            {LANGS.map((code) => (
              <button key={code} type="button" lang={code} aria-label={t.app.languages[code]} aria-pressed={lang === code} onClick={() => setLang(code)}>
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          {!narrow && (
            <button type="button" className="menu-item menu-fold" onClick={toggleMenu} aria-expanded={menuOpen} aria-label={foldLabel}>
              <Icon name="collapse" />
              <span className="menu-label">{foldLabel}</span>
            </button>
          )}
        </div>
      </aside>

      <main id="content" className="content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
