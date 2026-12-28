import { useState } from 'react';
import { ChartTooltip, type TooltipRow } from '../components/ui';
import { MAP_HEIGHT, MAP_WIDTH, STATES } from './usStates';
import './StateMap.css';

export interface StateValue {
  /** its place on the color scale, 0 = lowest */
  step: number;
  /** the state's readout, under its name */
  rows: TooltipRow[];
}

interface StateMapProps {
  values: Record<string, StateValue>;
  selected: string;
  onSelect: (code: string) => void;
  label: string;
}

const shapeOf = Object.fromEntries(STATES.map((s) => [s.code, s]));

/**
 * The states colored by step. The map answers to the pointer only: the list of states in the
 * page's headline does the same with the keyboard, in one stop instead of fifty-one.
 */
export default function StateMap({ values, selected, onSelect, label }: StateMapProps) {
  const [over, setOver] = useState<string | null>(null);
  const shape = over ? shapeOf[over] : undefined;
  const value = over ? values[over] : undefined;

  return (
    <div className="state-map">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={label}>
        {STATES.map((s) => (
          <path
            key={s.code}
            d={s.d}
            data-step={values[s.code]?.step}
            onClick={values[s.code] && (() => onSelect(s.code))}
            // a finger chooses; only a mouse can point without choosing
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(s.code)}
            onPointerLeave={() => setOver(null)}
          />
        ))}
        {/* outlines go last, so no neighbor covers them */}
        {shapeOf[selected] && <path className="state-selected" d={shapeOf[selected].d} />}
        {shape && value && <path className="state-over" d={shape.d} />}
      </svg>
      {shape && value && (
        <div
          className="state-tip"
          aria-hidden="true"
          // near an edge it opens toward the middle of the map, so it is never cut
          data-side={shape.x < 190 ? 'start' : shape.x > 760 ? 'end' : undefined}
          data-below={shape.y < 160 || undefined}
          style={{ left: `${(shape.x / MAP_WIDTH) * 100}%`, top: `${(shape.y / MAP_HEIGHT) * 100}%` }}
        >
          <ChartTooltip title={shape.name} rows={value.rows} />
        </div>
      )}
    </div>
  );
}
