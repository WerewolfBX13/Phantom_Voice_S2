import StudioApp from '@/components/StudioApp';
import { listOutputs, listVoices } from '@/lib/disk-store';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [voices, outputs] = await Promise.all([listVoices(), listOutputs()]);

  return <StudioApp initialVoices={voices} initialOutputs={outputs} />;
}
