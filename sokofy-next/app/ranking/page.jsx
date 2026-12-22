import '@/app/styles/vanilla/pages/ranking.css';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, logoDaLoja, mt } from '@/lib/format';

export const metadata = { title: 'Ranking de Lojas', description: 'Os melhores vendedores da Sokofy por vendas, avaliações e reputação.', alternates: { canonical: '/ranking' } };
export const revalidate = 300;

const MEDALHA = { OURO: 'Ouro', PRATA: 'Prata', BRONZE: 'Bronze' };

export default async function Ranking() {
  let lista = [], periodo = null, erro = null;
  try { const r = await request('GET', '/bazars/ranking', { next: { revalidate: 300 } }); lista = r?.data?.ranking || []; periodo = r?.data?.period; }
  catch (e) { erro = e?.message || 'Não foi possível carregar o ranking.'; }
  return (
    <div className="nx-wrap" style={{ maxWidth: 640 }}>
      <h1 className="nx-h">Ranking de Lojas</h1>
      <p className="nx-sub">{typeof periodo === 'string' ? periodo : 'Quem mais vendeu este mês, com medalhas Bronze, Prata e Ouro.'}</p>
      {erro ? <div className="nx-empty"><p>{erro}</p></div> : !lista.length ? <div className="nx-empty"><h3>Ainda sem ranking</h3></div> : (
        <ol style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 10 }}>
          {lista.map((x, i) => {
            const b = x.bazar || x;
            const rank = x.rank || i + 1;
            const logo = logoDaLoja(b);
            const tier = x.tier || x.medal;
            return (
              <li key={b.id || i}>
                <Link href={`/loja/${b.slug || b.id}`} className="nx-loja">
                  <b style={{ width: 28, textAlign: 'center' }}>{rank <= 3 ? ['1.º', '2.º', '3.º'][rank - 1] : `#${rank}`}</b>
                  {logo ? <img loading="lazy" decoding="async" className="nx-av" src={cld(logo, 96)} alt="" width="42" height="42" /> : <span className="nx-av" aria-hidden="true">{(b.name || '?').charAt(0).toUpperCase()}</span>}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{b.name}</div>
                    <div className="u-caption">{tier && MEDALHA[tier] ? `Medalha ${MEDALHA[tier]} · ` : ''}{x.salesCount != null ? `${x.salesCount} vendas` : x.sales != null ? `${x.sales} vendas` : ''}{x.revenue != null ? ` · ${mt(x.revenue)}` : ''}</div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
