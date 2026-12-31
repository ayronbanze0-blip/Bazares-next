import TopoCriar from '@/components/criacao/TopoCriar';
import RequireAuth from '@/components/auth/RequireAuth';
import ReelEditor from '@/components/forms/ReelEditor';
export const metadata = { title: 'Novo reel', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="sk-criar pg-body hm" style={{ maxWidth: 920 }}><TopoCriar tipo="reel" titulo="Novo reel" texto="Um vídeo curto ou várias fotos, com legenda e produto." /><h1 className="nx-h">Criar reel</h1><p className="nx-sub">Um vídeo curto ou várias fotos, com legenda e produto.</p><ReelEditor /></div></RequireAuth>; }
