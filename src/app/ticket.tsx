import ConcernWorkspace from '../components/concern-workspace';
import ConcernPreview from '../components/concern-preview';
import { useSession } from '../services/auth';

// Keeps explicit demo accounts on the temporary preview while real Students use private persistence.
export default function TicketScreen() {
  const session = useSession();
  return session?.demo ? <ConcernPreview /> : <ConcernWorkspace />;
}
