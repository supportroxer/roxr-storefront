import { useEffect, useState } from 'react';
import markup from '../templates/category-chips.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

const FILTER_MAP = {
  'Round Neck': 'CORE TEE',
  'Oversized': 'OVERSIZED',
  'French Terry': 'FRENCH TERRY',
  'Crop Top': 'CROP TOP',
  'Polo': 'POLO',
};

export default function CategoryChips() {
  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    const scroll = document.getElementById('roxr-category-scroll');
    const chips = scroll?.querySelectorAll('.roxr-category-chip') || [];
    chips.forEach((chip) => {
      const isActive = chip.dataset.filter === activeFilter;
      chip.classList.toggle('active', isActive);
      chip.setAttribute('aria-pressed', String(isActive));
      chip.addEventListener('click', handleChipClick);
    });
    return () => {
      chips.forEach((chip) => chip.removeEventListener('click', handleChipClick));
    };
  }, [activeFilter]);

  const handleChipClick = (e) => {
    const chip = e.currentTarget;
    const label = chip.dataset.filter || 'All';
    const tagFilter = FILTER_MAP[label] || label;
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

  return <HtmlFragment markup={markup} className="roxr-category-chips-wrapper" />;
}
