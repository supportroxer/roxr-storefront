import AdminSidebar from './AdminSidebar.jsx';
import AdminMain from './AdminMain.jsx';

export default function AdminWorkspace() {
  return <div className="admin-shell" id="admin-workspace" hidden><AdminSidebar /><AdminMain /></div>;
}
