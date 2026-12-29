'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { REACTIONS } from '@/lib/reacoes';
import Camada from '@/components/ui/Camada';
import { Glifo } from './Reaccao';
import { ChatAvatar } from './chat-ui';

// "Reações" (openReactorsModal): separadores por reacção com contagens e lista paginada
// (GET /feed/:tipo/:id/reactors?value&page → { reactors, counts, meta }).
const Premium = <span className="fc-verified" title="Premium"><svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12" aria-hidden="true"><path d="M12 2l2.4 1.2 2.6-.6 1.4 2.3 2.5.9-.2 2.7 1.7 2.1-1.7 2.1.2 2.7-2.5.9-1.4 2.3-2.6-.6L12 22l-2.4-1.2-2.6.6-1.4-2.3-2.5-.9.2-2.7L1.6 13.6l1.7-2.1-.2-2.7 2.5-.9 1.4-2.3 2.6.6z" /><path d="M9 12.5l2 2 4-4.5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
const Nota = ({ children, ...r }) => <div style={{ textAlign: 'center', padding: 24, color: 'var(--t3)', fontSize: 13 }} {...r}>{children}</div>;

export default function Reactores({ tipo, id, fechar }) {
  const [valor, setValor] = useState(null), [lista, setLista] = useState(null), [erro, setErro] = useState('');
  const [contagens, setContagens] = useState({}), [mais, setMais] = useState(false);
  const pagina = useRef({ n: 1, total: 1, ocupado: false, gen: 0 });
  const pedirPagina = useCallback((n) => request('GET', `/feed/${tipo}/${encodeURIComponent(id)}/reactors`, { params: { ...(valor ? { value: valor } : {}), page: n } }), [tipo, id, valor]);
  useEffect(() => {
    const p = pagina.current, gen = ++p.gen;
    p.n = 1; p.ocupado = false; setLista(null); setErro(''); setMais(false);
    pedirPagina(1).then((r) => {
      if (gen !== p.gen) return;
      const d = r?.data || {}; p.total = d.meta?.pages || 1;
      setContagens(d.counts || {}); setLista(d.reactors || []); setMais(p.total > 1);
    }).catch((e) => { if (gen === p.gen) setErro(e?.message || 'Não foi possível carregar.'); });
  }, [pedirPagina]);
  async function aoRolar(e) {
    const el = e.currentTarget, p = pagina.current;
    if (p.ocupado || p.n >= p.total || el.scrollTop + el.clientHeight <= el.scrollHeight - 120) return;
    p.ocupado = true; const gen = p.gen;
    try {
      const d = (await pedirPagina(p.n + 1))?.data || {};
      if (gen !== p.gen) return;
      p.n += 1; p.total = d.meta?.pages || p.total; setLista((l) => [...(l || []), ...(d.reactors || [])]); setMais(p.n < p.total);
    } catch (err) { avisar(err?.message || 'Não foi possível carregar mais.', 'err'); }
    if (gen === p.gen) p.ocupado = false;
  }
  const soma = Object.values(contagens).reduce((a, b) => a + b, 0);
  return (
    <Camada titulo="Reações" fechar={fechar}>
      <div role="tablist" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 10, marginBottom: 6, borderBottom: '1px solid var(--brd)' }}>
        <button type="button" role="tab" aria-selected={!valor} className={`rx-tab${!valor ? ' on' : ''}`} onClick={() => setValor(null)}>Todas <b>{soma}</b></button>
        {REACTIONS.filter((r) => contagens[r.value] > 0).map((r) => <button key={r.value} type="button" role="tab" aria-selected={valor === r.value} aria-label={r.label} className={`rx-tab${valor === r.value ? ' on' : ''}`} style={valor === r.value ? { color: r.color } : undefined} onClick={() => setValor(r.value)}><Glifo valor={r.value} tamanho={18} /> <b>{contagens[r.value]}</b></button>)}
      </div>
      <div className="rx-lista" onScroll={aoRolar} style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '55vh', overflowY: 'auto' }}>
        {erro ? <Nota role="alert">{erro}</Nota> : lista === null ? <Nota>A carregar…</Nota> : !lista.length ? <Nota>Ainda ninguém reagiu.</Nota> : lista.map((rx, i) => {
          const u = rx.user || rx;
          return (
            <Link key={`${u.id}-${i}`} href={`/pessoa/${u.username || u.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 2px', color: 'inherit', textDecoration: 'none' }}>
              <span style={{ position: 'relative', display: 'flex', flexShrink: 0 }}>
                <ChatAvatar nome={u.name} size={40} foto={u.avatarUrl} />
                <span style={{ position: 'absolute', bottom: -3, right: -3, background: 'var(--surf)', borderRadius: '50%', lineHeight: 1, padding: 1, display: 'flex' }}><Glifo valor={rx.value || 1} tamanho={15} /></span>
              </span>
              <span style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>{u.name || 'Utilizador'}{u.isPremium ? Premium : null}</span>
            </Link>
          );
        })}
        {mais && !erro && <Nota>A carregar mais…</Nota>}
      </div>
    </Camada>
  );
}
