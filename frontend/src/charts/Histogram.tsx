import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { ChartTooltip } from '../components/ui';
import { ChartFrame } from './ChartFrame';
import { CHART } from './theme';

export interface HistogramBin {
  /** where the bin starts, in the unit of the x-axis */
  start: number;
  count: number;
  /** heading of the tooltip: the bin's range in words ("$4,000 to $6,000") */
  title: string;
}

interface HistogramProps {
  bins: HistogramBin[];
  label: string;
  countName: string;
  formatCount: (value: number) => string;
  /** x-axis labels, shown only for bins that start on a multiple of `tickEvery` */
  formatTick: (start: number) => string;
  tickEvery: number;
  /** reference values on the x-axis, lowest first, and the word printed beside each */
  markers?: { value: number; text: string }[];
  height?: number;
}

/** How many things fall in each band of a measure: touching bars, round ticks, reference lines.
    The counts have no axis: the shape is the message, and the tooltip and the table have them. */
export default function Histogram({ bins, label, countName, formatCount, formatTick, tickEvery, markers = [], height = 200 }: HistogramProps) {
  const ticks = bins.filter((b) => b.start % tickEvery === 0).map((b) => b.start);
  // a marker is drawn through the middle of the bar its value falls in
  const binOf = (value: number) => bins.reduce((found, b) => (b.start <= value ? b : found), bins[0]);

  return (
    <ChartFrame label={label} height={height}>
      <ResponsiveContainer>
        <BarChart accessibilityLayer={false} data={bins} margin={{ top: 26, right: 0, bottom: 0, left: 0 }} barCategoryGap={1}>
          <XAxis {...CHART.axis} dataKey="start" ticks={ticks} tickFormatter={formatTick} interval="equidistantPreserveStart" minTickGap={18} tickMargin={8} />
          <Tooltip
            cursor={CHART.cursorBand}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const bin = active ? (payload?.[0]?.payload as HistogramBin | undefined) : undefined;
              return bin ? <ChartTooltip title={bin.title} rows={[{ name: countName, value: formatCount(bin.count) }]} /> : null;
            }}
          />
          <Bar dataKey="count" fill={CHART.fill} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          {bins.length > 0 &&
            markers.map((marker, i) => {
              // two words side by side: the first one ends at its line, the second one starts there
              const before = i === 0 && markers.length > 1;
              return (
                <ReferenceLine
                  key={marker.text}
                  x={binOf(marker.value).start}
                  stroke={CHART.ink}
                  strokeWidth={1.5}
                  strokeDasharray={i > 0 ? '3 4' : undefined}
                  label={{ value: marker.text, position: before ? 'insideTopRight' : 'insideTopLeft', dy: -24, ...CHART.label }}
                />
              );
            })}
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
