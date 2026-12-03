import { describe, expect, it } from 'vitest';
import { FLOW, buildFlow } from './flow';

const deposit = (id: string, customer_id: string | null) => ({ id, customer_id });

describe('buildFlow', () => {
  it('draws one line per deposit and separates the unattributed ones', () => {
    const { lines, groups } = buildFlow([deposit('1', 'a'), deposit('2', null), deposit('3', 'a')]);
    expect(lines.map((l) => [l.id, l.attributed])).toEqual([
      ['1', true],
      ['3', true],
      ['2', false],
    ]);
    expect(groups).toMatchObject([{ customerId: 'a', count: 2 }]);
  });

  it('gathers customers beyond the limit without losing deposits', () => {
    const many = Array.from({ length: 9 }, (_, i) => deposit(`${i}`, `c${i}`));
    const { lines, groups } = buildFlow(many);
    expect(groups).toHaveLength(FLOW.maxCustomers);
    expect(groups.at(-1)).toMatchObject({ customerId: null, count: 5 });
    expect(lines).toHaveLength(9);
  });

  it('caps the number of lines and handles no deposits', () => {
    expect(
      buildFlow(Array.from({ length: 80 }, (_, i) => deposit(`${i}`, 'a'))).lines,
    ).toHaveLength(FLOW.maxLines);
    expect(buildFlow([])).toEqual({ lines: [], groups: [] });
  });
});
