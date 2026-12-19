import { describe, expect, it } from 'vitest';
import {
  SIZE_CHARTS,
  SIZE_CHART_CATEGORIES,
  cmToInches,
  getSizeChart,
  inchesToCm,
  recommendSize,
} from '../../src/lib/size-finder.js';

describe('ROXR Smart Size Finder charts', () => {
  it('contains exactly the nine supplied chart categories', () => {
    expect(Object.keys(SIZE_CHARTS).sort()).toEqual([...SIZE_CHART_CATEGORIES].sort());
    expect(SIZE_CHART_CATEGORIES).toHaveLength(9);
  });

  it('encodes the supplied garment measurements exactly', () => {
    expect(getSizeChart('mens_polo_regular').rows.map(r => r.values)).toEqual([
      [38, 40, 42, 44, 46],
      [17, 17.5, 18, 18.5, 19],
      [27, 28, 29, 30, 31],
      [8, 8.5, 9, 9.5, 10],
      [19, 20, 21, 22, 23],
    ]);
    expect(getSizeChart('mens_round_neck_regular').rows).toEqual(getSizeChart('mens_polo_regular').rows);
    expect(getSizeChart('mens_oversized').rows[0].values).toEqual([42, 44, 46, 48, 50]);
    expect(getSizeChart('mens_drop_shoulder').rows[1].values).toEqual([20, 21, 22, 23, 24]);
    expect(getSizeChart('mens_french_terry').rows.map(r => r.label)).toEqual([
      'Chest Full', 'Chest Half', 'Shoulder', 'Body Length', 'Sleeve Length', 'Bottom Half',
    ]);
    expect(getSizeChart('womens_oversized').rows[0].values).toEqual([40, 42, 44, 46, 48]);
    expect(getSizeChart('womens_drop_shoulder').rows[1].values).toEqual([21, 22, 23, 24, 25]);
    expect(getSizeChart('womens_crop_top').rows.map(r => r.values)).toEqual([
      [36, 38, 40, 42, 44],
      [14.5, 15, 15.5, 16, 16.5],
      [17, 18, 19, 20, 21],
      [7, 7.5, 8, 8.5, 9],
    ]);
  });

  it('marks only the supplied women’s regular chest as body-based', () => {
    expect(getSizeChart('womens_regular_round_neck').basis).toBe('body');
    expect(getSizeChart('womens_regular_round_neck').rows[0]).toMatchObject({
      label: 'Chest (Body)',
      basis: 'body',
      values: [[34, 35], [36, 37], [38, 40], [41, 43], [44, 46]],
    });
    for (const [id, chart] of Object.entries(SIZE_CHARTS)) {
      if (id !== 'womens_regular_round_neck') expect(chart.basis).toBe('garment');
    }
  });
});

describe('recommendation logic', () => {
  it('recommends the exact garment size', () => {
    const result = recommendSize({ chartCategory: 'mens_round_neck_regular', method: 'garment', chestIn: 42 });
    expect(result).toMatchObject({ status: 'ok', recommendedSize: 'L', confidence: 'Best Match' });
  });

  it('handles between-size garment chest with a neighbouring alternative', () => {
    const result = recommendSize({ chartCategory: 'mens_polo_regular', method: 'garment', chestIn: 43 });
    expect(result.status).toBe('ok');
    expect(['M', 'L']).toContain(result.recommendedSize);
    expect(result.alternativeSize).toBeTruthy();
    expect(result.alternativeReason).toMatch(/between sizes/i);
  });

  it('matches body ranges only on the body-based women’s chart', () => {
    expect(recommendSize({ chartCategory: 'womens_regular_round_neck', method: 'body', chestIn: 39 }).recommendedSize).toBe('L');
    expect(recommendSize({ chartCategory: 'womens_regular_round_neck', method: 'body', chestIn: 35.5 }).recommendedSize).toBe('S');
    expect(recommendSize({ chartCategory: 'womens_regular_round_neck', method: 'body', chestIn: 40.5 }).recommendedSize).toBe('L');
  });

  it('does not silently compare body chest with a garment chart', () => {
    const result = recommendSize({ chartCategory: 'mens_oversized', method: 'body', chestIn: 40 });
    expect(result.status).toBe('needs-garment-comparison');
    expect(result.message).toMatch(/finished garment/i);
  });

  it('uses an explicit ease allowance only when supplied', () => {
    const result = recommendSize({ chartCategory: 'mens_oversized', method: 'body', chestIn: 40, allowanceIn: 4 });
    expect(result).toMatchObject({ status: 'ok', recommendedSize: 'M', allowanceUsed: 4 });
    expect(result.allowanceNote).toMatch(/ease allowance/i);
  });

  it('asks for missing and out-of-range measurements instead of guessing', () => {
    expect(recommendSize({ chartCategory: 'mens_polo_regular', method: 'garment' }).status).toBe('needs-chest');
    expect(recommendSize({ chartCategory: 'mens_polo_regular', method: 'garment', chestIn: 999 }).status).toBe('out-of-range');
    expect(recommendSize({ chartCategory: 'unknown', method: 'garment', chestIn: 40 }).status).toBe('unavailable-chart');
    expect(recommendSize({ chartCategory: null, method: 'garment', chestIn: 40 }).status).toBe('unavailable-chart');
  });

  it('surfaces conflicting chest and shoulder signals', () => {
    const result = recommendSize({ chartCategory: 'mens_polo_regular', method: 'garment', chestIn: 38, shoulderIn: 19 });
    expect(result.status).toBe('conflict');
    expect(result.primarySize).toBe('S');
    expect(result.shoulderSize).toBe('XXL');
  });

  it('does not auto-size-up for an oversized preference on a regular chart', () => {
    const result = recommendSize({ chartCategory: 'mens_round_neck_regular', method: 'garment', chestIn: 40, preferredFit: 'Oversized' });
    expect(result.recommendedSize).toBe('M');
    expect(result.alternativeSize).toBe('L');
    expect(result.alternativeReason).toMatch(/next size/i);
  });

  it('reports stock overlay without changing the chart recommendation', () => {
    const result = recommendSize({ chartCategory: 'mens_round_neck_regular', method: 'garment', chestIn: 42, availableSizes: ['S', 'M'] });
    expect(result.recommendedSize).toBe('L');
    expect(result.recommendedAvailable).toBe(false);
  });

  it('converts inches and centimetres', () => {
    expect(inchesToCm(10)).toBeCloseTo(25.4);
    expect(cmToInches(25.4)).toBeCloseTo(10);
  });
});
