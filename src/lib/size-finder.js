// ROXR Smart Size Finder data and recommendation engine.
//
// Source of truth: the official ROXR Men's and Women's size charts supplied
// for this feature. Do not add invented measurements here.
//
// Measurement basis matters:
// - mens_* and most womens_* charts are finished garment measurements.
// - womens_regular_round_neck chest is a BODY measurement range.
//
// Body-to-garment allowance: the supplied documents do not define a numeric
// body-to-garment ease allowance. To avoid inventing one, body measurements
// on garment charts are converted only with an explicitly labelled,
// adjustable comparison allowance in the UI. The engine always reports the
// allowance used and never silently equates body chest with garment chest.

export const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL'];

export const SIZE_CHART_CATEGORIES = Object.freeze([
  'mens_polo_regular',
  'mens_round_neck_regular',
  'mens_oversized',
  'mens_drop_shoulder',
  'mens_french_terry',
  'womens_regular_round_neck',
  'womens_oversized',
  'womens_drop_shoulder',
  'womens_crop_top',
]);

const garment = (label, values) => ({ label, basis: 'garment', values });
const bodyRange = (label, values) => ({ label, basis: 'body', values });

export const SIZE_CHARTS = Object.freeze({
  mens_polo_regular: {
    id: 'mens_polo_regular',
    title: "Men's Polo — Regular Fit",
    audience: 'Men',
    fit: 'Regular',
    basis: 'garment',
    rows: [
      garment('Chest Full', [38, 40, 42, 44, 46]),
      garment('Shoulder', [17, 17.5, 18, 18.5, 19]),
      garment('Body Length', [27, 28, 29, 30, 31]),
      garment('Sleeve Length', [8, 8.5, 9, 9.5, 10]),
      garment('Bottom Half', [19, 20, 21, 22, 23]),
    ],
  },
  mens_round_neck_regular: {
    id: 'mens_round_neck_regular',
    title: "Men's Round Neck — Regular Fit",
    audience: 'Men',
    fit: 'Regular',
    basis: 'garment',
    rows: [
      garment('Chest Full', [38, 40, 42, 44, 46]),
      garment('Shoulder', [17, 17.5, 18, 18.5, 19]),
      garment('Body Length', [27, 28, 29, 30, 31]),
      garment('Sleeve Length', [8, 8.5, 9, 9.5, 10]),
      garment('Bottom Half', [19, 20, 21, 22, 23]),
    ],
  },
  mens_oversized: {
    id: 'mens_oversized',
    title: "Men's Oversized T-Shirt",
    audience: 'Men',
    fit: 'Oversized',
    basis: 'garment',
    rows: [
      garment('Chest Full', [42, 44, 46, 48, 50]),
      garment('Shoulder', [19, 20, 21, 22, 23]),
      garment('Body Length', [27, 28, 29, 30, 31]),
      garment('Sleeve Length', [9, 9.5, 10, 10.5, 11]),
      garment('Bottom Half', [21, 22, 23, 24, 25]),
    ],
  },
  mens_drop_shoulder: {
    id: 'mens_drop_shoulder',
    title: "Men's Drop Shoulder Oversized",
    audience: 'Men',
    fit: 'Oversized',
    basis: 'garment',
    rows: [
      garment('Chest Full', [42, 44, 46, 48, 50]),
      garment('Shoulder', [20, 21, 22, 23, 24]),
      garment('Body Length', [27, 28, 29, 30, 31]),
      garment('Sleeve Length', [9, 9.5, 10, 10.5, 11]),
      garment('Bottom Half', [21, 22, 23, 24, 25]),
    ],
  },
  mens_french_terry: {
    id: 'mens_french_terry',
    title: "Men's French Terry — Relaxed Oversized",
    audience: 'Men',
    fit: 'Relaxed Oversized',
    basis: 'garment',
    rows: [
      garment('Chest Full', [42, 44, 46, 48, 50]),
      garment('Chest Half', [21, 22, 23, 24, 25]),
      garment('Shoulder', [20, 21, 22, 23, 24]),
      garment('Body Length', [27, 28, 29, 30, 31]),
      garment('Sleeve Length', [9.5, 10, 10.5, 11, 11.5]),
      garment('Bottom Half', [21, 22, 23, 24, 25]),
    ],
  },
  womens_regular_round_neck: {
    id: 'womens_regular_round_neck',
    title: "Women's Regular Fit — Round Neck",
    audience: 'Women',
    fit: 'Regular',
    basis: 'body',
    rows: [
      bodyRange('Chest (Body)', [[34, 35], [36, 37], [38, 40], [41, 43], [44, 46]]),
      garment('Shoulder', [14, 14.5, 15, 15.5, 16]),
      garment('Length', [26, 27, 28, 29, 30]),
    ],
  },
  womens_oversized: {
    id: 'womens_oversized',
    title: "Women's Oversized T-Shirt",
    audience: 'Women',
    fit: 'Oversized',
    basis: 'garment',
    rows: [
      garment('Chest', [40, 42, 44, 46, 48]),
      garment('Shoulder', [19, 20, 21, 22, 23]),
      garment('Length', [25, 26, 27, 28, 29]),
    ],
  },
  womens_drop_shoulder: {
    id: 'womens_drop_shoulder',
    title: "Women's Drop Shoulder Oversized",
    audience: 'Women',
    fit: 'Oversized',
    basis: 'garment',
    rows: [
      garment('Chest', [40, 42, 44, 46, 48]),
      garment('Shoulder', [21, 22, 23, 24, 25]),
      garment('Length', [25, 26, 27, 28, 29]),
      garment('Sleeve', [8.5, 9, 9.5, 10, 10.5]),
    ],
  },
  womens_crop_top: {
    id: 'womens_crop_top',
    title: "Women's Crop Top",
    audience: 'Women',
    fit: 'Regular',
    basis: 'garment',
    rows: [
      garment('Chest', [36, 38, 40, 42, 44]),
      garment('Shoulder', [14.5, 15, 15.5, 16, 16.5]),
      garment('Length', [17, 18, 19, 20, 21]),
      garment('Sleeve', [7, 7.5, 8, 8.5, 9]),
    ],
  },
});

export function getSizeChart(category) {
  return SIZE_CHARTS[String(category || '')] || null;
}

export function inchesToCm(inches) {
  return Number(inches) * 2.54;
}

export function cmToInches(cm) {
  return Number(cm) / 2.54;
}

export function convertMeasurement(value, fromUnit) {
  const number = Number(value);
  if (!Number.isFinite(number)) return NaN;
  return fromUnit === 'cm' ? cmToInches(number) : number;
}

function formatMeasurement(inches, unit = 'in') {
  if (!Number.isFinite(Number(inches))) return '—';
  if (unit === 'cm') return `${round1(inchesToCm(inches))} cm`;
  return `${round1(inches)}"`;
}

function formatChartValue(value, unit = 'in') {
  if (Array.isArray(value)) {
    return `${formatMeasurement(value[0], unit)}–${formatMeasurement(value[1], unit)}`;
  }
  return formatMeasurement(value, unit);
}

function round1(value) {
  return Math.round(Number(value) * 10) / 10;
}

function rowFor(chart, label) {
  return chart.rows.find(row => row.label.toLowerCase() === String(label).toLowerCase()) || null;
}

function nearestGarmentIndex(values, target) {
  let best = 0;
  let bestDistance = Infinity;
  values.forEach((value, index) => {
    const distance = Math.abs(Number(value) - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return { index: best, distance: bestDistance };
}

function bodyRangeIndex(ranges, target) {
  for (let i = 0; i < ranges.length; i++) {
    const [min, max] = ranges[i];
    if (target >= min && target <= max) return { index: i, inside: true, distance: 0 };
  }
  let best = 0;
  let bestDistance = Infinity;
  ranges.forEach(([min, max], index) => {
    const distance = target < min ? min - target : target - max;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return { index: best, inside: false, distance: bestDistance };
}

function neighborIndex(index, direction) {
  const next = index + direction;
  return next >= 0 && next < SIZE_ORDER.length ? next : null;
}

/**
 * Recommend a size from a chart.
 *
 * Input modes:
 * - garment: measurements are finished-garment inches (or converted to inches)
 * - body: measurements are body inches. On the one body-based chart this is
 *   compared with body ranges. On garment charts the caller must supply an
 *   explicit `allowanceIn` (default null = unavailable). The engine never
 *   silently treats body chest as garment chest.
 *
 * Availability is intentionally NOT used to pick the primary recommendation;
 * callers overlay stock state afterwards. Traffic-light explanation fields
 * are returned for the UI.
 */
export function recommendSize({
  chartCategory,
  method = 'garment',
  chestIn = null,
  shoulderIn = null,
  allowanceIn = null,
  preferredFit = null,
  availableSizes = null,
} = {}) {
  const chart = getSizeChart(chartCategory);
  if (!chart) {
    return {
      status: 'unavailable-chart',
      chart: null,
      message: 'A verified ROXR size chart is not assigned to this product yet. Please check the garment label or contact ROXR support.',
    };
  }

  const chestRow = chart.rows.find(row => row.label.toLowerCase().startsWith('chest')) || null;
  if (!chestRow) {
    return { status: 'unavailable-chart', chart, message: 'This chart has no chest measurement to recommend from.' };
  }

  const chest = chestIn === null || chestIn === '' ? NaN : Number(chestIn);
  if (!Number.isFinite(chest)) {
    return {
      status: 'needs-chest',
      chart,
      message: method === 'body'
        ? 'Enter your chest measurement to continue.'
        : 'Enter the chest measurement of a similar garment laid flat.',
    };
  }
  if (chest <= 0 || chest > 80) {
    return { status: 'out-of-range', chart, message: 'That chest measurement looks outside the range covered by this chart. Please re-measure.' };
  }

  const isBodyChart = chart.basis === 'body';
  let effectiveChest = chest;
  let allowanceUsed = 0;
  let allowanceNote = null;

  if (method === 'body' && !isBodyChart) {
    if (allowanceIn === null || allowanceIn === '' || !Number.isFinite(Number(allowanceIn))) {
      return {
        status: 'needs-garment-comparison',
        chart,
        method,
        message: 'This chart uses finished garment measurements, so body chest cannot be compared directly. Measure a similar T-shirt you own, laid flat, or choose a personal ease allowance below.',
      };
    }
    allowanceUsed = Number(allowanceIn);
    if (allowanceUsed < 0 || allowanceUsed > 12) {
      return { status: 'out-of-range', chart, message: 'Ease allowance must be between 0" and 12".' };
    }
    effectiveChest = chest + allowanceUsed;
    allowanceNote = `Body chest ${round1(chest)}" + your ${round1(allowanceUsed)}" ease allowance compared with garment chest.`;
  }

  let primary;
  if (isBodyChart && method === 'body') {
    primary = bodyRangeIndex(chestRow.values, effectiveChest);
  } else if (isBodyChart) {
    return {
      status: 'needs-body-measurement',
      chart,
      method,
      message: "This women's regular chart is based on body chest ranges. Enter your body chest measurement, or compare shoulder/length with a similar garment without treating garment chest as body chest.",
    };
  } else {
    primary = nearestGarmentIndex(chestRow.values, effectiveChest);
  }

  // Reject measurements far outside the chart instead of clamping to an
  // edge size (catches unit mix-ups like cm typed as inches).
  {
    const vals = chestRow.values.map(v => Number(v)).filter(Number.isFinite);
    if (vals.length > 1) {
      const sorted = [...vals].sort((a, b) => a - b);
      const steps = sorted.slice(1).map((v, i) => v - sorted[i]).filter(s => s > 0);
      const step = steps.length ? Math.min(...steps) : 0;
      const lo = Math.min(...vals), hi = Math.max(...vals);
      if (step > 0 && (effectiveChest < lo - step || effectiveChest > hi + step)) {
        return { status: 'out-of-range', chart, method, message: effectiveChest < lo
          ? 'That chest measurement is smaller than this chart covers. Please re-measure (check the unit).'
          : 'That chest measurement is larger than this chart covers. Please re-measure (check the unit).' };
      }
    }
  }
  const shoulderRow = rowFor(chart, 'Shoulder');
  const shoulder = shoulderIn === null || shoulderIn === '' ? NaN : Number(shoulderIn);
  let shoulderIndex = null;
  let shoulderConflict = false;
  if (shoulderRow && Number.isFinite(shoulder)) {
    if (shoulder <= 0 || shoulder > 30) {
      return { status: 'out-of-range', chart, message: 'That shoulder measurement looks outside the range covered by this chart. Please re-measure.' };
    }
    if (chart.id === 'womens_regular_round_neck' && method !== 'body') {
      shoulderIndex = nearestGarmentIndex(shoulderRow.values, shoulder).index;
    } else {
      shoulderIndex = nearestGarmentIndex(shoulderRow.values, shoulder).index;
    }
    shoulderConflict = shoulderIndex !== primary.index && Math.abs(shoulderIndex - primary.index) > 1;
  }

  if (shoulderConflict) {
    return {
      status: 'conflict',
      chart,
      method,
      primarySize: SIZE_ORDER[primary.index],
      shoulderSize: SIZE_ORDER[shoulderIndex],
      confidence: 'Check measurements',
      message: `Chest points to ${SIZE_ORDER[primary.index]} but shoulder points to ${SIZE_ORDER[shoulderIndex]}. Re-measure, or prioritise the measurement that matters most for this style.`,
      allowanceUsed,
      allowanceNote,
      effectiveChestIn: effectiveChest,
    };
  }

  const available = Array.isArray(availableSizes) && availableSizes.length
    ? SIZE_ORDER.filter(size => availableSizes.includes(size))
    : null;
  const primarySize = SIZE_ORDER[primary.index];
  const belowIdx = neighborIndex(primary.index, -1);
  const aboveIdx = neighborIndex(primary.index, 1);
  const neighbors = [
    belowIdx === null ? null : SIZE_ORDER[belowIdx],
    aboveIdx === null ? null : SIZE_ORDER[aboveIdx],
  ].filter(Boolean);

  let alternative = null;
  let alternativeReason = null;
  if (preferredFit === 'Oversized' && chart.fit !== 'Oversized') {
    alternative = aboveIdx === null ? null : SIZE_ORDER[aboveIdx];
    alternativeReason = alternative
      ? 'You asked for a looser look. This chart already reflects the garment’s intended fit, so consider the next size up only for extra room.'
      : 'You are already at the largest chart size; this chart cannot go looser.';
  } else if (preferredFit === 'Regular' && (chart.fit === 'Oversized' || chart.fit === 'Relaxed Oversized')) {
    alternative = belowIdx === null ? null : SIZE_ORDER[belowIdx];
    alternativeReason = alternative
      ? 'You asked for a closer fit. The product is cut oversized, so the next size down will look less roomy.'
      : 'You are already at the smallest chart size for this oversized cut.';
  } else if (!isBodyChart || primary.inside === false) {
    const aboveValue = aboveIdx === null ? null : (Array.isArray(chestRow.values[aboveIdx]) ? chestRow.values[aboveIdx][0] : chestRow.values[aboveIdx]);
    const belowValue = belowIdx === null ? null : (Array.isArray(chestRow.values[belowIdx]) ? chestRow.values[belowIdx][1] : chestRow.values[belowIdx]);
    const tied = aboveValue !== null && belowValue !== null
      && Math.abs(effectiveChest - aboveValue) === Math.abs(effectiveChest - belowValue)
      && effectiveChest > belowValue && effectiveChest < aboveValue;
    const distBelow = aboveValue === null ? Infinity : Math.abs(effectiveChest - aboveValue);
    const distAbove = belowValue === null ? Infinity : Math.abs(effectiveChest - belowValue);
    alternative = tied
      ? SIZE_ORDER[primary.index === aboveIdx ? belowIdx : aboveIdx]
      : (distBelow <= distAbove
        ? (aboveIdx === null ? null : SIZE_ORDER[aboveIdx])
        : (belowIdx === null ? null : SIZE_ORDER[belowIdx]));
    alternativeReason = alternative
      ? 'Your measurement falls between sizes. The alternative is the nearest neighbouring size.'
      : null;
  } else if (shoulderIndex !== null && shoulderIndex !== primary.index) {
    alternative = SIZE_ORDER[shoulderIndex];
    alternativeReason = 'Shoulder measurement points to this neighbouring size; chest remains the primary guide for this chart.';
  }

  const confidence = primary.inside
    ? 'Best Match'
    : (primary.distance <= 1 ? 'Best Match' : 'Alternative Size');

  let explanation;
  if (method === 'body' && isBodyChart) {
    explanation = primary.inside
      ? `Your body chest falls inside the ${primarySize} range on this chart.`
      : `Your body chest is closest to the ${primarySize} range on this chart.`;
  } else if (method === 'body') {
    explanation = `Including your ${round1(allowanceUsed)}" ease allowance, size ${primarySize} is the closest garment match.`;
  } else {
    explanation = primary.inside
      ? `Size ${primarySize} is the closest match for the garment measurements entered.`
      : `Size ${primarySize} is the closest match. Your measurement falls between chart sizes, so check the alternative if you prefer a ${preferredFit === 'Oversized' ? 'roomier' : 'closer'} feel.`;
  }

  return {
    status: 'ok',
    chart,
    method,
    recommendedSize: primarySize,
    confidence,
    explanation,
    alternativeSize: alternative,
    alternativeReason,
    neighbors,
    fitLabel: chart.fit,
    preferredFit: preferredFit || null,
    allowanceUsed: method === 'body' && !isBodyChart ? allowanceUsed : 0,
    allowanceNote,
    effectiveChestIn: effectiveChest,
    chestBasis: isBodyChart && method === 'body' ? 'body' : 'garment',
    shoulderSize: shoulderIndex === null ? null : SIZE_ORDER[shoulderIndex],
    availableSizes: available,
    recommendedAvailable: available ? available.includes(primarySize) : null,
    message: explanation,
  };
}

export function chartRowsForDisplay(chart, unit = 'in') {
  if (!chart) return [];
  return chart.rows.map(row => ({
    label: row.label,
    basis: row.basis,
    values: row.values.map(value => formatChartValue(value, unit)),
  }));
}
