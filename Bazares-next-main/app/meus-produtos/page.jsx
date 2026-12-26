import RequireAuth from '@/components/auth/RequireAuth';
import MeusProdutosView from '@/components/comercio/MeusProdutosView';
export const metadata = { title: 'Os meus produtos', robots: { index: false, follow: false } };

export default async function Page({ searchParams }) { const sp = await searchParams; const p = Number(Array.isArray(sp.pagina) ? sp.pagina[0] : sp.pagina) || 1; return <RequireAuth><div className="pg-body"><MeusProdutosView pagina={p} /></div></RequireAuth>; }
