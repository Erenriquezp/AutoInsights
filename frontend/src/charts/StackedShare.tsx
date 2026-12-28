import './StackedShare.css';

export interface SharePart {
  key: string;
  name: string;
  value: number;
  /** the share as text ("31%") */
  share: string;
  /** step of the ordered scale (1 = best), or "missing" for the part that is absence of data */
  tone: 1 | 2 | 3 | 4 | 5 | 6 | 'missing';
}

/**
 * Parts of one whole: a single bar split in proportion, then the same parts by name with their
 * share. The part that is missing data is hatched and neutral, and goes last.
 */
export default function StackedShare({ parts }: { parts: SharePart[] }) {
  return (
    <div className="share">
      {/* the list says the same, in words */}
      <div className="share-bar" aria-hidden="true">
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <span key={p.key} className="share-tone" data-tone={p.tone} style={{ flexGrow: p.value }} />
          ))}
      </div>
      <ul className="share-list">
        {parts.map((p) => (
          <li key={p.key}>
            <span className="share-tone share-swatch" data-tone={p.tone} aria-hidden="true" />
            {p.name}
            <span className="share-value">{p.share}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
