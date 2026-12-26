import { request } from '@/lib/api';
import ComunidadesView from '@/components/social/ComunidadesView';

const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Comunidades', description: 'Grupos de compradores e vendedores de Moçambique na Sokofy.', alternates: { canonical: '/comunidades' } };

// A primeira lista (Descobrir) vem do servidor para o Google; filtros e "As minhas" correm no browser.
export default async function Comunidades({ searchParams }) {
  const q = pick((await searchParams).q).trim();
  let grupos = [], erro = null;
  try { grupos = (await request('GET', '/groups', { params: { q: q || undefined, limit: 60 }, next: { revalidate: 60 } }))?.data?.groups || []; }
  catch (e) { erro = e?.message || 'Não foi possível carregar as comunidades.'; }
  return <ComunidadesView iniciais={grupos} erroInicial={erro} q0={q} />;
}
