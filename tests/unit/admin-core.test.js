import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '../../src/lib/csv.js';
import { validateImageFile } from '../../src/lib/image-compress.js';
import { canTransition } from '../../src/lib/order-flow.js';

describe('CSV boundary', () => {
  it('round-trips quoted values without executing formulas', () => {
    const rows = [['name', 'note'], ['=HYPERLINK("x")', 'a, "quoted"']];
    const parsed = parseCsv(toCsv(rows));
    expect(parsed[1][0]).toBe("'=HYPERLINK(\"x\")");
    expect(parsed[1][1]).toBe('a, "quoted"');
  });
});

describe('image validation', () => {
  it('accepts jpg/png/webp and rejects larger or unsupported files', () => {
    expect(() => validateImageFile({ type: 'image/png', size: 100 })).not.toThrow();
    expect(() => validateImageFile({ type: 'image/gif', size: 100 })).toThrow(/JPG/);
    expect(() => validateImageFile({ type: 'image/png', size: 8 * 1024 * 1024 })).not.toThrow();
    expect(() => validateImageFile({ type: 'image/png', size: 9 * 1024 * 1024 })).toThrow(/8 MB/);
  });
});

describe('order status flow', () => {
  it('blocks skips and terminal changes', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true);
    expect(canTransition('pending', 'delivered')).toBe(false);
    expect(canTransition('cancelled', 'pending')).toBe(false);
    expect(canTransition('returned', 'refunded')).toBe(true);
  });
});
