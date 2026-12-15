import { useEffect, useState } from 'react';
import Picture from './Picture.jsx';

const DEFAULT_CHIPS = [
  { label: 'Round Neck', filter: 'CORE TEE' },
  { label: 'Oversized', filter: 'OVERSIZED' },
  { label: 'French Terry', filter: 'FRENCH TERRY' },
  { label: 'Crop Top', filter: 'CROP TOP' },
  { label: 'Polo', filter: 'POLO' },
];

const CHIP_IMAGES = {
  'Round Neck': 'categories/men-core-tee',
  'Oversized': 'categories/mens-streetwear-hero',
  'French Terry': 'categories/men-black-hoodie',
  'Crop Top': 'categories/women-crop-top',
  'Polo': 'categories/men-polo',
};

function normalizeChips(value) {
  if (!value) return DEFAULT_CHIPS;
  if (Array.isArray(value)) {
    const chips = value
      .map(item => ({
        label: String(item?.label ?? item?.q ?? item?.name ?? '').trim(),
        filter: String(item?.filter ?? item?.a ?? item?.tag ?? item?.label ?? item?.q ?? '').trim(),
      }))
      .filter(chip => chip.label);
    return chips.length ? chips : DEFAULT_CHIPS;
  }
  const chips = String(value)
    .split(/\r?\n/)
    .map(line => {
      const split = line.indexOf('|');
      if (split < 0) return { label: line.trim(), filter: line.trim() };
      return { label: line.slice(0, split).trim(), filter: line.slice(split + 1).trim() || line.slice(0, split).trim() };
    })
    .filter(chip => chip.label);
  return chips.length ? chips : DEFAULT_CHIPS;
}

export default function CategoryChips() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [chips, setChips] = useState(() => normalizeChips(window.ROXRStore?.getSettings?.().categoryChips));

  useEffect(() => {
    const sync = () => setChips(normalizeChips(window.ROXRStore?.getSettings?.().categoryChips));
    sync();
    document.addEventListener('roxr:category-chips', sync);
    return () => document.removeEventListener('roxr:category-chips', sync);
  }, []);

  const handleChipClick = e => {
    const chip = e.currentTarget;
    const label = chip.dataset.label || 'All';
    const tagFilter = chip.dataset.tagFilter || label;
    setActiveFilter(label);
    if (window.ROXRStore && typeof window.ROXRStore.setFilter === 'function') {
      window.ROXRStore.setFilter(tagFilter);
      return;
    }
    const legacyFilter = document.querySelector(`.filter[data-filter="${tagFilter}"]`);
    if (legacyFilter) {
      legacyFilter.click();
    } else {
      document.dispatchEvent(new CustomEvent('roxr:filter', { detail: { filter: tagFilter } }));
    }
  };

  return (
    <section className="roxr-category-chips" aria-label="Shop by category">
      <div className="roxr-chip-scroll" id="roxr-category-scroll">
        {chips.map((chip, index) => {
          const label = chip.label;
          const tagFilter = chip.filter || label;
          return (
            <button
              type="button"
              className={`roxr-category-chip${activeFilter === label ? ' active' : ''}`}
              data-label={label}
              data-tag-filter={tagFilter}
              id={`roxr-chip-${index + 1}`}
              key={`${label}-${tagFilter}`}
              aria-pressed={activeFilter === label ? 'true' : 'false'}
              onClick={handleChipClick}
            >
              <Picture name={CHIP_IMAGES[label] || 'categories/men-core-tee'} alt="" sizes="(max-width: 768px) 88px, 120px" width={88} eager={index < 4} />
              <span className="roxr-category-chip-label" id={`roxr-chip-${index + 1}-label`}>{label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
