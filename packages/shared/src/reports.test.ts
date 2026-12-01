import { describe, expect, it } from 'vitest';
import { daysInRange, fillDaily, pctChange, previousRange, reportQuerySchema } from './reports';

describe('reports helpers', () => {
  it('counts days inclusively, across month ends', () => {
    expect(daysInRange('2026-11-01', '2026-11-01')).toBe(1);
    expect(daysInRange('2026-11-25', '2026-12-04')).toBe(10);
  });

  it('compares with the equally long period just before', () => {
    expect(previousRange('2026-11-08', '2026-11-14')).toEqual({ from: '2026-11-01', to: '2026-11-07' });
  });

  it('zero-fills days with no sales', () => {
    const d = fillDaily('2026-11-01', '2026-11-03', [{ date: '2026-11-02', revenuePkr: 500, orders: 2 }]);
    expect(d.map((x) => x.revenuePkr)).toEqual([0, 500, 0]);
  });

  it('reports % change, null when nothing to compare with', () => {
    expect(pctChange(150, 100)).toBe(50);
    expect(pctChange(5, 0)).toBeNull();
    expect(pctChange(0, 0)).toBe(0);
  });

  it('rejects reversed or too-long ranges', () => {
    expect(reportQuerySchema.safeParse({ from: '2026-11-05', to: '2026-11-01' }).success).toBe(false);
    expect(reportQuerySchema.safeParse({ from: '2025-01-01', to: '2026-11-01' }).success).toBe(false);
    expect(reportQuerySchema.safeParse({ from: '2026-11-01', to: '2026-11-30' }).success).toBe(true);
  });
});
