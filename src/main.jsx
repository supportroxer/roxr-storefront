import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

document.addEventListener('error', (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = 'true';
  image.srcset = '';
  image.src = '/images/placeholder.svg';
}, true);

createRoot(document.getElementById('root')).render(<App />);
