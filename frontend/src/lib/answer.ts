// What an answer of "Ask the data" can say for itself. The query was written by a model, so
// nothing is claimed that its rows do not show. Pure functions, unit-tested in answer.test.ts.

import type { AskAnswer } from './types';

export type Cell = string | number | null;

/** The rows as points of the chart: rows without a number to draw are left out. */
export function answerPoints({ columns, rows, chart }: AskAnswer): { x: Cell; y: number }[] {
  const xi = Math.max(0, chart.x ? columns.indexOf(chart.x) : 0);
  const yi = Math.max(0, chart.y ? columns.indexOf(chart.y) : 1);
  return rows.flatMap((row) => (typeof row[yi] === 'number' ? [{ x: row[xi], y: row[yi] }] : []));
}

export type Finding =
  | { kind: 'leads'; name: Cell; value: number }
  | { kind: 'change'; from: Cell; start: number; to: Cell; end: number }
  | { kind: 'none' };

export function findingOf(answer: AskAnswer): Finding {
  const points = answerPoints(answer);
  // a line is read from left to right, whatever the order of its rows
  if (answer.chart.type === 'line') points.sort((a, b) => Number(a.x) - Number(b.x));
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length < 2) return { kind: 'none' };
  if (answer.chart.type === 'line') return { kind: 'change', from: first.x, start: first.y, to: last.x, end: last.y };
  if (answer.chart.type === 'bar' && points.every((p) => p.y <= first.y)) return { kind: 'leads', name: first.x, value: first.y };
  return { kind: 'none' };
}

const CLAUSE = /\s+(?=(?:FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT)\b)/gi;
// a function name counts only before its bracket: "count" is also a column of the tables
const KEYWORD =
  /\b(?:SELECT|DISTINCT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|AS|AND|OR|NOT|IN|BETWEEN|LIKE|ASC|DESC|CASE|WHEN|THEN|ELSE|END|(?:SUM|AVG|MIN|MAX|COUNT|MEDIAN|ROUND)(?=\s*\())\b/gi;

/** A query on one line, with a line per clause and its keywords marked. Quoted text is left alone. */
export function sqlTokens(sql: string): { text: string; keyword: boolean }[] {
  const tokens: { text: string; keyword: boolean }[] = [];
  // odd pieces are quoted: 'text' or "name"
  sql.split(/('(?:[^']|'')*'|"[^"]*")/).forEach((piece, i) => {
    if (i % 2) {
      tokens.push({ text: piece, keyword: false });
      return;
    }
    const lines = piece.replace(CLAUSE, '\n');
    let end = 0;
    for (const match of lines.matchAll(KEYWORD)) {
      if (match.index > end) tokens.push({ text: lines.slice(end, match.index), keyword: false });
      tokens.push({ text: match[0], keyword: true });
      end = match.index + match[0].length;
    }
    if (end < lines.length) tokens.push({ text: lines.slice(end), keyword: false });
  });
  return tokens;
}
