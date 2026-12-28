import { squareAround } from '../lib/shape';
import { STATES } from './usStates';
import './StateShape.css';

const shapes = new Map(STATES.map((s) => [s.code, { d: s.d, box: squareAround(s.d) }]));

/** The outline of one state, as large as it fits: its picture next to its name. */
export function StateShape({ code, size = 22 }: { code: string; size?: number }) {
  const shape = shapes.get(code);
  if (!shape) return null;
  return (
    <svg className="state-shape" width={size} height={size} viewBox={shape.box} aria-hidden="true" focusable="false">
      <path d={shape.d} />
    </svg>
  );
}
