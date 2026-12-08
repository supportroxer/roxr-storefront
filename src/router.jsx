import { lazy, Suspense } from 'react';
import StorefrontPage from './pages/StorefrontPage.jsx';
import NotFound from './components/NotFound.jsx';

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

export default function Router() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin' || path.endsWith('/admin.html')) {
    return <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><AdminPage /></Suspense>;
  }
  if (path === '/' || path.endsWith('/index.html')) return <StorefrontPage />;
  return <NotFound />;
}
