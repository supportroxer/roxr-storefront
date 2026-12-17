import { lazy, Suspense } from 'react';
import StorefrontPage from './pages/StorefrontPage.jsx';
import NotFound from './components/NotFound.jsx';

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation.jsx'));

export default function Router() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const productMatch = /^\/product\/([^/]+)$/.exec(path);
  if (productMatch) {
    window.location.replace(`/#/product/${productMatch[1]}${window.location.search}`);
    return <div className="roxr-skeleton" aria-hidden="true" />;
  }
  if (path === '/admin' || path.endsWith('/admin.html')) {
    return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><AdminPage /></Suspense>;
  }
  if (path === '/' || path.endsWith('/index.html')) return <StorefrontPage />;
  if (path === '/order-confirmation') return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><OrderConfirmation /></Suspense>;
  return <NotFound />;
}
