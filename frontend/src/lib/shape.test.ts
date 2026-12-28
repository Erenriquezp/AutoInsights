import { describe, expect, it } from 'vitest';
import { STATES } from '../charts/usStates';
import { odometerDigits, squareAround } from './shape';

describe('squareAround', () => {
  it('fits the smallest square around a shape, with the shape in its middle', () => {
    expect(squareAround('M10,10l20,0l0,10l-20,0z')).toBe('10 5 20 20');
  });

  it('covers every part of a state made of islands', () => {
    expect(squareAround('M0,0l2,0l0,2zM8,8l2,0l0,2z')).toBe('0 0 10 10');
  });

  it('gives every state a square on the map', () => {
    for (const state of STATES) {
      const [, , width, height] = squareAround(state.d).split(' ').map(Number);
      expect(width, state.name).toBeGreaterThan(0);
      expect(height).toBe(width);
    }
  });
});

describe('odometerDigits', () => {
  it('fills six wheels, like the dashboard of a car', () => {
    expect(odometerDigits(89_000)).toEqual(['0', '8', '9', '0', '0', '0']);
  });

  it('rounds, and grows when six wheels are not enough', () => {
    expect(odometerDigits(1_234_567.6)).toEqual(['1', '2', '3', '4', '5', '6', '8']);
  });
});
