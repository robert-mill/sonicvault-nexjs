import { getPublicCatalog } from '@/lib/catalog';
import SonicVaultStore from '@/components/SonicVaultStore';

export default function HomePage() {
  // Runs strictly on the server: strips Google Drive file IDs before hydration
  const publicClips = getPublicCatalog();
  return <SonicVaultStore clips={publicClips} />;
}