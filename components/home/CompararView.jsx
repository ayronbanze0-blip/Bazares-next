'use client';
import FolhaAccoes from '@/components/FolhaAccoes';
import { AoCarrinho } from '@/components/comercio/FolhasLote1';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, mt } from '@/lib/format';
import Icone from '@/components/Icone';

// Comparar = comparar.html do www (ronda 208c): grelha lado a lado (preço com "Mais barato", linhas de características,
// "Só diferenças", remover, limpar). Lê a lista guardada no aparelho (sokofy_cmp, a mesma do botão "Comparar este produto");
// ?ids=a,b continua a funcionar como ligação partilhável.
const LINHAS = [
  ['Estado', (p) => p.condition], ['Marca', (p) => p.brand], ['Tamanho', (p) => p.size], ['Cor', (p) => p.color],
  ['Localização', (p) => p.location], ['Entrega', (p) => p.deliveryMethod], ['Prazo', (p) => p.deliveryTime],
  ['Garantia', (p) => p.warranty], ['Devolução', (p) => p.returnPolicy], ['Pagamento', (p) => p.paymentMethods],
  ['Stock', (p) => (p.stock == null ? '' : p.stock > 0 ? `${p.stock} disponíveis` : 'Esgotado')], ['Loja', (p) => p.bazar && p.bazar.name],
];
const txt = (v) => (Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v).trim());
const lerIds = () => { try { return JSON.parse(localStorage.getItem('sokofy_cmp') || '[]').filter((x) => x && x.id).map((x) => String(x.id)).slice(0, 3); } catch { return []; } };
const gravarIds = (ids) => { try { localStorage.setItem('sokofy_cmp', JSON.stringify(ids.map((id) => ({ id })))); window.dispatchEvent(new Event('sokofy:cmp')); } catch {} };

export default function CompararView() {
  const params = useSearchParams();
  const [ps, setPs] = useState(null), [soDif, setSoDif] = useState(false);
  useEffect(() => {
    const doLink = (params.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3);
    const ids = doLink.length ? doLink : lerIds();
    if (!ids.length) { setPs([]); return undefined; }
    let vivo = true;
    Promise.allSettled(ids.map((id) => request('GET', `/products/${encodeURIComponent(id)}`))).then((res) => {
      if (!vivo) return;
      const ok = []; const guardar = lerIds();
      res.forEach((r, i) => { const p = r.status === 'fulfilled' ? r.value?.data?.product : null; if (p) ok.push(p); else if (r.status === 'rejected' && r.reason?.status === 404) guardar.splice(guardar.indexOf(ids[i]), 1); });
      if (!doLink.length) gravarIds(guardar);
      setPs(ok);
    });
    return () => { vivo = false; };
  }, [params]);

  const remover = (id) => { gravarIds(lerIds().filter((x) => x !== String(id))); setPs((l) => l.filter((p) => String(p.id) !== String(id))); };
  const limpar = () => { gravarIds([]); setPs([]); };

  return (
    <div className="pg-cp">
      <div id="view" className="pg-body hm">
        <header className="hm-head"><h1>Comparar produtos</h1><p>Veja preços e características lado a lado.</p></header>
        <div id="cp-body">
          {ps === null ? <div className="skel" style={{ height: 320, borderRadius: 20 }} />
            : !ps.length ? <div className="empty"><div className="empty-ico"><Icone n="box" s={28} w={1.6} /></div><h3>Ainda não escolheu produtos.</h3><p>Abra um produto e toque em &quot;Comparar este produto&quot;. Pode comparar até 3.</p><Link className="btn btn-primary" href="/explorar">Explorar produtos</Link></div>
              : (() => {
                const n = ps.length, menor = Math.min(...ps.map((p) => Number(p.price) || Infinity));
                const cols = `104px repeat(${n}, minmax(148px, 190px))`;
                const linhas = LINHAS.map(([l, f]) => { const v = ps.map((p) => txt(f(p))); return v.some(Boolean) ? { l, v, igual: v.every((x) => x === v[0]) } : null; }).filter((x) => x && !(soDif && x.igual));
                return (
                  <>
                    <div className="cp-tools">
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}><span className="switch"><input type="checkbox" checked={soDif} onChange={(e) => setSoDif(e.target.checked)} /><span className="switch__track" /><span className="switch__thumb" /></span> Só diferenças</label>
                      <button className="btn btn-ghost btn-sm" onClick={limpar}>Limpar</button>
                    </div>
                    <div className="cp-wrap">
                      <div className="cp-grid" style={{ gridTemplateColumns: cols }}>
                        <div className="cp-c cp-l" />
                        {ps.map((p) => { const img = cld(p.images?.[0]?.url || '', 300); return (
                          <div className="cp-c" key={p.id}><div className="cp-imgw">{img ? <img className="cp-img" src={img} alt={p.name} loading="lazy" /> : <div className="cp-img" />}<button className="cp-x" onClick={() => remover(p.id)} aria-label="Remover"><Icone n="close" s={14} w={2.4} /></button></div><div className="cp-name">{p.name}</div></div>
                        ); })}
                        <div className="cp-c cp-l">Preço</div>
                        {ps.map((p) => <div className="cp-c" key={p.id}><div className="cp-price">{mt(p.price)}</div>{n > 1 && Number(p.price) === menor ? <span className="cp-best">Mais barato</span> : null}</div>)}
                        {linhas.map(({ l, v, igual }) => (
                          <div key={l} style={{ display: 'contents' }} className={igual ? 'cp-row--same' : 'cp-row--diff'}>
                            <div className="cp-c cp-l">{l}</div>
                            {v.map((x, i) => <div key={i} className={`cp-c ${igual ? 'cp-row--same' : 'cp-row--diff'}`}>{x || <span style={{ color: 'var(--t4)' }}>—</span>}</div>)}
                          </div>
                        ))}
                        <div className="cp-c cp-l" />
                        {ps.map((p) => <div className="cp-c" key={p.id}><Link className="btn btn-primary btn-sm btn-block" href={`/produto/${p.slug || p.id}`}>Ver produto</Link><FolhaAccoes titulo={p.name} sub={mt(p.price)} href={`/produto/${p.slug || p.id}`} abrir="Ver produto"><AoCarrinho id={p.id} /></FolhaAccoes></div>)}
                      </div>
                    </div>
                  </>
                );
              })()}
        </div>
      </div>
    </div>
  );
}
