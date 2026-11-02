import { useEffect } from 'react';
import AdminLogin from '../components/AdminLogin.jsx';
import AdminWorkspace from '../components/AdminWorkspace.jsx';
import AdminProductDialog from '../components/AdminProductDialog.jsx';
import AdminToast from '../components/AdminToast.jsx';

export default function AdminPage() {
  useEffect(() => {
    window.ROXR_SUPABASE_CONFIG ||= { url: '', anonKey: '', adminEmails: [] };
    let active = true;
    (async () => {
      await import('../legacy/admin.js');
      if (active) await import('../legacy/admin-auth.js');
    })();
    return () => { active = false; };
  }, []);

  return <><AdminLogin /><AdminWorkspace /><AdminProductDialog /><AdminToast /></>;
}
