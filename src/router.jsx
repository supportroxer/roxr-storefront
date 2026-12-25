import { lazy, Suspense } from 'react';
import StorefrontPage from './pages/StorefrontPage.jsx';
import NotFound from './components/NotFound.jsx';
import { collectionSlug } from './lib/collections.js';

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation.jsx'));
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'));
const CollectionPage = lazy(() => import('./pages/CollectionPage.jsx'));

export default function Router() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const productMatch = /^\/products?\/([^/]+)$/.exec(path);
  const hashProduct = /^#\/product\/([^/]+)$/.exec(window.location.hash || '');
  if (productMatch || (path === '/' && hashProduct)) {
    return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><ProductPage /></Suspense>;
  }
  const collectionMatch = /^\/collections\/([^/]+)$/.exec(path);
  if (collectionMatch) {
    if (!collectionSlug(collectionMatch[1])) return <NotFound />;
    return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><CollectionPage /></Suspense>;
  }
  if (path === '/admin' || path.endsWith('/admin.html')) {
    return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><AdminPage /></Suspense>;
  }
  if (path === '/' || path.endsWith('/index.html')) return <StorefrontPage />;
  if (path === '/order-confirmation') return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><OrderConfirmation /></Suspense>;
  return <NotFound />;
}
