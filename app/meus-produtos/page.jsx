import '@/app/styles/vanilla/pages/meus_produtos.css';
import RequireAuth from '@/components/auth/RequireAuth';
import MeusProdutosView from '@/components/comercio/MeusProdutosView';
export const metadata = { title: 'Os meus produtos', robots: { index: false, follow: false } };

export default async function Page({ searchParams }) { const sp = await searchParams; const p = Number(Array.isArray(sp.pagina) ? sp.pagina[0] : sp.pagina) || 1; return <RequireAuth><div className="nx-wrap"><h1 className="nx-h">Os meus produtos</h1><MeusProdutosView pagina={p} /></div></RequireAuth>; }
