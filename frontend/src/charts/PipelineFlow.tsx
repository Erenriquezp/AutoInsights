import { useId } from 'react';
import { useSize } from '../lib/useSize';
import './PipelineFlow.css';

interface PipelineFlowProps {
  /** rows read, and rows left after cleaning: the band is as tall as its rows */
  read: number;
  kept: number;
  /** what the band splits into */
  tables: string[];
  dropped: string;
  label: string;
  /** the stage being told (0 to 3): its quarter stays lit, the rest dims */
  stage: number;
}

/** Room for the longest table name, to the right of its strand. */
const NAMES = 176;

/**
 * The rows of the source file on their way to the published tables. The height of the band is the
 * number of rows, so what cleaning removes is seen leaving it. Its four quarters line up with the
 * four stages written under it.
 */
export default function PipelineFlow({ read, kept, tables, dropped, label, stage }: PipelineFlowProps) {
  const { ref, width: w, height: h } = useSize<HTMLDivElement>();
  const id = useId();
  const named = w >= 620;
  const [clean, split] = [w * 0.25, w * 0.75];
  const end = named ? w - NAMES : w;
  const before = h * 0.72;
  const after = before * (kept / read);
  const strand = after / tables.length;
  const half = named ? 5 : 3;
  const gap = (h - 14) / (tables.length - 1);
  const middle = (split + end) / 2;

  return (
    <div ref={ref} className="flow" role="img" aria-label={label}>
      {w > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-band`}>
              <stop offset="0" stopColor="var(--step-1)" />
              <stop offset="0.45" stopColor="var(--data-rest)" />
              <stop offset="1" stopColor="var(--data)" />
            </linearGradient>
            <linearGradient id={`${id}-out`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--step-2)" />
              <stop offset="1" stopColor="var(--step-2)" stopOpacity="0" />
            </linearGradient>
            <mask id={`${id}-lit`}>
              <rect width={w} height={h} fill="white" fillOpacity="0.34" />
              <rect className="flow-lit" x={0} width={w * 0.25} height={h} fill="white" style={{ translate: `${stage * w * 0.25}px` }} />
            </mask>
          </defs>
          <g mask={`url(#${id}-lit)`}>
            <path d={`M0 0H${split}V${after}H${clean}V${before}H0Z`} fill={`url(#${id}-band)`} />
            <path
              d={`M${clean} ${after + 2}C${clean + w * 0.06} ${after + 2} ${clean + w * 0.07} ${h * 0.8} ${clean + w * 0.08} ${h}H${clean + w * 0.02}C${clean + w * 0.015} ${h * 0.9} ${clean + 2} ${before} ${clean} ${before}Z`}
              fill={`url(#${id}-out)`}
            />
            {tables.map((table, i) => {
              const [y, z] = [strand * i, 7 + gap * i];
              return (
                <path
                  key={table}
                  d={`M${split - 1} ${y + 0.5}C${middle} ${y + 0.5} ${middle} ${z - half} ${end} ${z - half}V${z + half}C${middle} ${z + half} ${middle} ${y + strand - 0.5} ${split - 1} ${y + strand - 0.5}Z`}
                  fill="var(--data)"
                />
              );
            })}
          </g>
          <text x={clean + w * 0.1} y={h - 6}>
            {dropped}
          </text>
          {named &&
            tables.map((table, i) => (
              <text key={table} x={end + 10} y={12 + gap * i}>
                {table}
              </text>
            ))}
        </svg>
      )}
    </div>
  );
}
