import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, logoDaLoja, plural } from '@/lib/format';
import Icone from '@/components/Icone';
import AvatarLoja from '@/components/marketplace/AvatarLoja';

export const metadata = { title: 'Ranking de Lojas', description: 'Os melhores vendedores da Sokofy por vendas, avaliações e reputação.', alternates: { canonical: '/ranking' } };
export const revalidate = 300;


export default async function Ranking() {
  let lista = [], periodo = null, erro = null;
  try { const r = await request('GET', '/bazars/ranking', { next: { revalidate: 300 } }); lista = r?.data?.ranking || []; periodo = r?.data?.period; }
  catch (e) { erro = e?.message || 'Não foi possível carregar o ranking.'; }
  return (
    <div className="pg-body hm">
      <header className="hm-head"><h1>Ranking de Lojas</h1><p>{periodo?.label ? `Ranking de ${periodo.label} — actualizado em tempo real` : 'Quem mais vendeu este mês, com destaque para as medalhas Bronze, Prata e Ouro'}</p></header>
      {erro ? <div className="empty"><p>{erro}</p></div> : !lista.length ? <div className="empty"><h3>Ainda sem vendas este mês</h3><p>Assim que houver encomendas entregues, o ranking aparece aqui.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div> : (
        <div className="rk-table">
          {lista.map((x, i) => {
            const b = x.bazar || x, rank = x.rank || i + 1, logo = logoDaLoja(b), tier = x.badge?.tier;
            return (
              <Link key={b.id || i} href={`/loja/${b.slug || b.id}`} className={`rk-row${tier === 'OURO' ? ' rk-ouro' : tier === 'PRATA' ? ' rk-prata' : ''}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className={`rk-num${rank <= 3 ? ` rk-num-${rank}` : ''}`}>{rank <= 3 ? <Icone n="trophy" s={18} w={2} /> : `#${rank}`}</span>
                {logo ? <img loading="lazy" decoding="async" className="rk-logo" src={cld(logo, 96)} alt="" /> : <AvatarLoja nome={x.name || b.name} size={44} />}
                <div className="rk-info"><div className="rk-name">{b.name}</div><div className="rk-seller">{x.name}</div></div>
                <div className="rk-stats">
                  {x.badge ? <span className={`medal-chip medal-${String(tier).toLowerCase()}`}>{x.badge.icon} {x.badge.label}</span> : null}
                  <div className="rk-count">{plural(x.totalEncomendas ?? x.salesCount ?? 0, 'venda')}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
