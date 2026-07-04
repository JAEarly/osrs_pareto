import { describe, expect, it } from 'vitest';
import { paretoFront } from './pareto';

interface P { x: number; y: number }
const p = (x: number, y: number): P => ({ x, y });

describe('paretoFront', () => {
  it('keeps only non-dominated points', () => {
    const points = [p(1, 5), p(3, 3), p(5, 1), p(2, 2), p(0, 0)];
    const front = paretoFront(points, t => t.x, t => t.y);
    expect(front).toEqual([p(1, 5), p(3, 3), p(5, 1)]);
  });

  it('keeps duplicated coordinate points (neither strictly better)', () => {
    const points = [p(1, 1), p(1, 1)];
    expect(paretoFront(points, t => t.x, t => t.y)).toHaveLength(2);
  });

  it('empty in, empty out', () => {
    expect(paretoFront<P>([], t => t.x, t => t.y)).toEqual([]);
  });
});
