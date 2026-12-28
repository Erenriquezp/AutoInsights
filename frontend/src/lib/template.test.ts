import { describe, expect, it } from 'vitest';
import { splitTemplate } from './template';

describe('splitTemplate', () => {
  it('separates the words from the slots, in order', () => {
    expect(splitTemplate('A {from} car costs {pct} less than a {to}')).toEqual([
      'A ',
      { slot: 'from' },
      ' car costs ',
      { slot: 'pct' },
      ' less than a ',
      { slot: 'to' },
    ]);
  });

  it('leaves out empty text around and between slots', () => {
    expect(splitTemplate('{a}{b}')).toEqual([{ slot: 'a' }, { slot: 'b' }]);
  });

  it('returns plain text as it is', () => {
    expect(splitTemplate('No slots')).toEqual(['No slots']);
    expect(splitTemplate('')).toEqual([]);
  });
});
