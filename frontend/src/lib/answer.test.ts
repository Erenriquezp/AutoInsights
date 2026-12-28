import { describe, expect, it } from 'vitest';
import { answerPoints, findingOf, sqlTokens } from './answer';
import type { AskAnswer } from './types';

const answer = (type: AskAnswer['chart']['type'], rows: AskAnswer['rows'], columns = ['x', 'y']): AskAnswer => ({
  question: 'q',
  sql: 'SELECT 1',
  columns,
  rows,
  chart: { type, x: type === 'number' ? null : columns[0], y: type === 'number' ? columns[0] : columns[1] },
  provider: 'fake',
  model: 'examples',
});

describe('findingOf', () => {
  it('names the first of a ranking', () => {
    expect(findingOf(answer('bar', [['ford', 9], ['ram', 4]]))).toEqual({ kind: 'leads', name: 'ford', value: 9 });
  });

  it('does not call first what is not the highest', () => {
    expect(findingOf(answer('bar', [['ram', 4], ['ford', 9]]))).toEqual({ kind: 'none' });
  });

  it('tells where a line starts and ends', () => {
    expect(findingOf(answer('line', [[1991, 5], [2000, 7], [2020, 30]]))).toEqual({
      kind: 'change', from: 1991, start: 5, to: 2020, end: 30,
    });
  });

  it('goes from the oldest year to the newest, whatever the order of the rows', () => {
    expect(findingOf(answer('line', [[2020, 30], [1991, 5]]))).toEqual({ kind: 'change', from: 1991, start: 5, to: 2020, end: 30 });
  });

  it('claims nothing about tables, single numbers, short or empty answers', () => {
    expect(findingOf(answer('table', [['ford', 9], ['ram', 4]]))).toEqual({ kind: 'none' });
    expect(findingOf(answer('number', [[7990]], ['median_price']))).toEqual({ kind: 'none' });
    expect(findingOf(answer('bar', []))).toEqual({ kind: 'none' });
    expect(findingOf(answer('line', [[1991, 5]]))).toEqual({ kind: 'none' });
  });
});

describe('answerPoints', () => {
  it('reads the columns the chart names, whatever their order', () => {
    const swapped = { ...answer('bar', [[9, 'ford']], ['count', 'brand']), chart: { type: 'bar' as const, x: 'brand', y: 'count' } };
    expect(answerPoints(swapped)).toEqual([{ x: 'ford', y: 9 }]);
  });

  it('leaves out rows without a number to draw', () => {
    expect(answerPoints(answer('bar', [['ford', 9], ['ram', null]]))).toEqual([{ x: 'ford', y: 9 }]);
  });
});

describe('sqlTokens', () => {
  const sql = "SELECT model, SUM(count) AS n FROM t WHERE model = 'select FROM here' GROUP BY model ORDER BY n DESC LIMIT 10";
  const text = (s: string) => sqlTokens(s).map((token) => token.text).join('');

  it('starts a line at every clause', () => {
    expect(text(sql).split('\n').map((line) => line.split(' ')[0])).toEqual(['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'LIMIT']);
  });

  it('marks keywords, but not inside quotes', () => {
    const marked = sqlTokens(sql).filter((token) => token.keyword).map((token) => token.text);
    expect(marked).toEqual(['SELECT', 'SUM', 'AS', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'DESC', 'LIMIT']);
    expect(text(sql)).toContain("'select FROM here'");
  });

  it('changes nothing but the line breaks', () => {
    expect(text(sql).replace(/\n/g, ' ')).toBe(sql);
    expect(text('SELECT a\nFROM t')).toBe('SELECT a\nFROM t');
  });
});
