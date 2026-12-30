'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Mente from '@/lib/mente';
import { rotaDe } from '@/lib/mente-rotas';

// "O que fazer agora" (porta de loadHoje, home.html): a Mente junta encomendas, produtos, loja e perfil e mostra o mais importante (até 3).
// Nunca pode partir o Início: qualquer falha deixa o cartão por mostrar.
const COR = { urgente: 'var(--red)', aviso: 'var(--amb)', info: 'var(--b-500)' };
export default function OQueFazer() {
  const { user } = useSession();
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!user?.id) return;
    let vivo = true;
    (async () => {
      try {
        const bz = await request('GET', '/bazars/me').then((r) => r?.data?.bazar || null).catch(() => null);
        const [rec, mine, prods, unread] = await Promise.allSettled([
          bz ? request('GET', '/orders/received', { params: { limit: 20 } }) : Promise.resolve(null),
          request('GET', '/orders/mine', { params: { limit: 10 } }),
          bz ? request('GET', '/products/mine', { params: { limit: 24 } }) : Promise.resolve(null),
          request('GET', '/chat/unread-count'),
        ]);
        const v = (r, k) => (r.status === 'fulfilled' ? r.value?.data?.[k] || [] : []);
        const encomendas = v(rec, 'orders').concat(v(mine, 'orders')), produtos = v(prods, 'products');
        const l = Mente.hoje({
          encomendas, produtos, bazar: bz, user,
          mediana: Mente.util.mediana(produtos.map((p) => p.price)),
          papelDe: (o) => Mente.encomenda.papel(o, user.id, 'BUYER'),
          numeros: { mensagensNaoLidas: unread.status === 'fulfilled' ? unread.value?.data?.count || 0 : 0, produtosPublicados: bz ? produtos.length : undefined },
        }, { max: 3 });
        vivo && setLista(Array.isArray(l) ? l : []);
      } catch { /* o Início nunca pode partir por causa disto */ }
    })();
    return () => { vivo = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lista.length) return null;
  return (
    <section className="card" style={{ padding: '12px 14px', margin: '12px 0' }} aria-label="O que fazer agora">
      <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>O que fazer agora</div>
      {lista.map((x, i) => {
        const href = rotaDe(x.accao);
        const corpo = <><span style={{ width: 9, height: 9, borderRadius: '50%', background: COR[x.nivel] || COR.info, marginTop: 6, flex: 'none' }} /><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 14, fontWeight: 600, overflowWrap: 'anywhere' }}>{x.texto}</span>{x.porque && <span className="u-caption" style={{ display: 'block' }}>{x.porque}</span>}</span></>;
        const est = { display: 'flex', gap: 10, alignItems: 'flex-start', width: '100%', textAlign: 'left', borderTop: '1px solid var(--brd)', padding: '9px 0', color: 'inherit', textDecoration: 'none' };
        return href ? <Link key={i} href={href} style={est}>{corpo}</Link> : <div key={i} style={est}>{corpo}</div>;
      })}
    </section>
  );
}
