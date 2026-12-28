// Stroke icons drawn for this app (24px grid, currentColor). Decorative: always aria-hidden.

const PATHS = {
  // the price curve
  overview: (
    <>
      <path d="M3 18c6 0 9-3 11-7s4-6 7-6" />
      <path d="M3 21h18" />
    </>
  ),
  vehicle: (
    <>
      <path d="M5 16H3v-4l2-5h11l3 5h2v4h-2" />
      <circle cx="7.5" cy="16.5" r="2" />
      <circle cx="16.5" cy="16.5" r="2" />
      <path d="M9.5 16.5h5" />
    </>
  ),
  // a folded map
  geography: (
    <>
      <path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7z" />
      <path d="M9 4v13M15 7v13" />
    </>
  ),
  ask: (
    <>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9h8M8 12.5h5" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  collapse: (
    <>
      <path d="M15 6l-6 6 6 6" />
      <path d="M20 6l-6 6 6 6" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </>
  ),
  /* what a panel is about */
  // a price tag
  price: (
    <>
      <path d="M12 3h8a1 1 0 0 1 1 1v8l-8.6 8.6a1.5 1.5 0 0 1-2.1 0l-6.9-6.9a1.5 1.5 0 0 1 0-2.1z" />
      <circle cx="16.5" cy="7.5" r="1.3" />
    </>
  ),
  // the gauge of a dashboard
  mileage: (
    <>
      <path d="M4.5 18.5a9.5 9.5 0 1 1 15 0" />
      <path d="M12 13.5l4-5" />
      <path d="M12 3.5v2M3.5 12.5h2M18.5 12.5h2" />
    </>
  ),
  ranking: (
    <>
      <path d="M9 20V5h6v15" />
      <path d="M9 11H3v9h18v-6h-6" />
    </>
  ),
  // a checked form
  condition: (
    <>
      <path d="M8 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-2" />
      <path d="M8.5 3h7v3.5h-7zM8.5 13.5l2.5 2.5 4.5-5" />
    </>
  ),
  falling: (
    <>
      <path d="M3 6l6.5 6.5 4-4L21 16" />
      <path d="M21 10.5V16h-5.5" />
    </>
  ),
  listings: <path d="M8.5 6H21M8.5 12H21M8.5 18H21M3.5 6h.5M3.5 12h.5M3.5 18h.5" />,
  /* the kinds of answer */
  bars: <path d="M4 5h15M4 12h10M4 19h6" />,
  number: <path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" />,
  /* actions */
  compare: (
    <>
      <path d="M4 8h15M15 4l4 4-4 4" />
      <path d="M20 16H5M9 12l-4 4 4 4" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </>
  ),
  send: <path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </>
  ),
  check: <path d="M4.5 12.5 10 18 20 6.5" />,
  table: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M3 10h18M3 15h18M10 10v9.5" />
    </>
  ),
  /* the pipeline and what runs it */
  read: (
    <>
      <path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>
  ),
  clean: <path d="M3 4.5h18l-7 8.5v6l-4 2v-8z" />,
  normalize: (
    <>
      <path d="M3 6h7M3 12h4M3 18h7" />
      <path d="M11 12h9M16.5 8.5 20 12l-3.5 3.5" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.5 21 8l-9 4.5L3 8z" />
      <path d="M3 12.5 12 17l9-4.5M3 16.8l9 4.5 9-4.5" />
    </>
  ),
  engine: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
      <path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M9 21h6M12 17v4" />
    </>
  ),
  cloud: <path d="M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5 4.8 4.8 0 0 1 17.5 19z" />,
  shield: (
    <>
      <path d="M12 3l8 3v5.5c0 4.6-3.2 8-8 9.5-4.8-1.5-8-4.9-8-9.5V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.5l3.5 2" />
    </>
  ),
  code: <path d="M8.5 7 3 12l5.5 5M15.5 7l5.5 5-5.5 5" />,
  book: (
    <>
      <path d="M12 6.5C10 4.8 7 4.5 3.5 4.5v14c3.5 0 6.5.3 8.5 2 2-1.7 5-2 8.5-2v-14c-3.5 0-6.5.3-8.5 2z" />
      <path d="M12 6.5v14" />
    </>
  ),
  // a wrench
  tools: <path d="M14.5 9.5a4.5 4.5 0 0 1 5.9-5.9l-3 3 .3 2.7 2.7.3 .6-.6a4.5 4.5 0 0 1-5.9 3.1L8 19.2a2.2 2.2 0 0 1-3.2-3.2z" />,
  briefcase: (
    <>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2" />
      <path d="M8.5 7.5V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5v2M3 13h18" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** The AutoInsights mark: a gauge with its needle in the accent. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" focusable="false">
      <path d="M4.3 19.5A11 11 0 1 1 23.7 19.5" stroke="#eceae4" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 15.5 20 9" stroke="#ef9f27" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="14" cy="15.5" r="2.2" fill="#ef9f27" />
      <path d="M7 15.5h1.8M19.2 15.5H21M14 5.5v1.8" stroke="#9aa0a8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
