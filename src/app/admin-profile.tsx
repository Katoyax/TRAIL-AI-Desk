import AdminWorkspaceLayout from '../components/admin-workspace-layout';
import StaffProfile from '../components/staff-profile';
import { useSession } from '../services/auth';

// Displays only the signed-in Admin's profile inside the protected shared workspace.
export default function AdminProfileScreen() {
  const session = useSession();
  if (!session || session.demo || session.user.role !== 'admin') return null;

  return <AdminWorkspaceLayout activeRoute="/admin-profile" scroll={false}>
    <StaffProfile name={session.user.name} email={session.user.email} account="Administrator" />
  </AdminWorkspaceLayout>;
}
