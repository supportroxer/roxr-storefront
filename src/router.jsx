import StorefrontPage from './pages/StorefrontPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

export default function Router() {
  return window.location.pathname.endsWith('/admin.html')
    ? <AdminPage />
    : <StorefrontPage />;
}
