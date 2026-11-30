import StorefrontPage from './pages/StorefrontPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import NotFound from './components/NotFound.jsx';

export default function Router() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin' || path.endsWith('/admin.html')) return <AdminPage />;
  if (path === '/' || path.endsWith('/index.html')) return <StorefrontPage />;
  return <NotFound />;
}
