import { useEffect } from 'react';
import '../admin.css';
import AdminLogin from '../components/AdminLogin.jsx';
import AdminWorkspace from '../components/AdminWorkspace.jsx';
import AdminProductDialog from '../components/AdminProductDialog.jsx';
import AdminToast from '../components/AdminToast.jsx';

export default function AdminPage() {
  useEffect(() => {
    let active = true;
    (async () => {
      await import('../legacy/admin.js');
      if (active) await import('../legacy/admin-auth.js');
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <AdminLogin />
      <AdminWorkspace />
      <AdminProductDialog />
      <AdminToast />
    </>
  );
}
