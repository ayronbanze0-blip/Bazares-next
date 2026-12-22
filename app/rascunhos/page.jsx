import '@/app/styles/vanilla/pages/rascunhos.css';
import RequireAuth from '@/components/auth/RequireAuth';
import Rascunhos from '@/components/criacao/Rascunhos';
export const metadata = { title: 'Rascunhos', description: 'Os seus rascunhos guardados — produtos, posts, histórias e reels por publicar.', robots: { index: false, follow: false } };
export default function Page() {
  return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Rascunhos</h1><p className="nx-sub">Continue de onde parou — produtos, posts, histórias e reels guardados neste aparelho.</p><Rascunhos /></div></RequireAuth>;
}
