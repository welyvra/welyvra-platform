import { describe, expect, it } from 'vitest';
import { dayLabel, niceMax, percent, tickIndexes } from './chart';

describe('chart helpers', () => {
  it('rounds the axis top up to 1, 2 or 5 × 10^n', () => {
    expect([0, 1, 3, 7, 10, 11, 42, 120].map(niceMax)).toEqual([1, 1, 5, 10, 10, 20, 50, 200]);
  });

  it('always labels the first and last bar', () => {
    expect(tickIndexes(0)).toEqual([]);
    expect(tickIndexes(3)).toEqual([0, 1, 2]);
    const ticks = tickIndexes(14);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBe(13);
    expect(ticks.length).toBeLessThanOrEqual(5);
  });

  it('labels days in UTC', () => {
    expect(dayLabel('2026-12-05', 'en')).toBe('Dec 5');
  });

  it('never shows 0% for some or 100% for not all', () => {
    expect(percent(0, 10)).toBe(0);
    expect(percent(1, 1000)).toBe(1);
    expect(percent(999, 1000)).toBe(99);
    expect(percent(5, 5)).toBe(100);
    expect(percent(3, 0)).toBe(0);
  });
});
