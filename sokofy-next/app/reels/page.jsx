import '@/app/styles/vanilla/pages/reels.css';
import Reels from '@/components/social/Reels';
export const metadata = { title: 'Reels', description: 'Vídeos curtos de lojas e produtos de Moçambique.', alternates: { canonical: '/reels' } };
export default function Page() { return <div className="nx-wrap" style={{ maxWidth: 480 }}><h1 className="nx-h">Reels</h1><Reels /></div>; }
