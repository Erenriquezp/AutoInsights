import { odometerDigits } from '../lib/shape';
import './Odometer.css';

/** Miles on the wheels of a car's odometer. The title next to it says the same in words. */
export function Odometer({ miles }: { miles: number }) {
  const digits = odometerDigits(miles);
  const first = digits.findIndex((digit) => digit !== '0');
  return (
    <span className="odometer" aria-hidden="true">
      {digits.map((digit, i) => (
        <span key={i} data-idle={i < first || undefined}>
          {digit}
        </span>
      ))}
    </span>
  );
}
