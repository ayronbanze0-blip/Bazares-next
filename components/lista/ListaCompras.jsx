'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { mt } from '@/lib/format';
import { LISTA_MAX, lerLista, guardarLista, novoItem, num, totalPorComprar } from '@/lib/lista';
import Camada from '@/components/ui/Camada';
import { perguntar } from '@/lib/camadas';

const SUGESTOES = ['Arroz', 'Óleo', 'Sabão', 'Açúcar', 'Carvão', 'Carregador'];
const Tick = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>;
const Lupa = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.2" y2="16.2" /></svg>;

export default function ListaCompras() {
  const { pronto, user } = useSession();
  const uid = user?.id;
  const [itens, setItens] = useState(null); // null = ainda a ler do aparelho
  const [novo, setNovo] = useState('');
  const [edit, setEdit] = useState(null); // item em edição
  const [aviso, setAviso] = useState('');
  const campo = useRef(null);

  useEffect(() => { if (pronto) setItens(lerLista(uid)); }, [pronto, uid]);
  if (itens === null) return <div className="empty" aria-busy="true">A carregar…</div>;

  const gravar = (l) => { setItens(l); if (!guardarLista(uid, l)) setAviso('Não foi possível guardar a lista neste aparelho (sem espaço?).'); else setAviso(''); };
  const adicionar = (nome) => {
    const n = String(nome || '').trim(); if (!n) { campo.current?.focus(); return; }
    if (itens.length >= LISTA_MAX) return setAviso(`A lista chegou ao limite de ${LISTA_MAX} itens.`);
    gravar([novoItem(n), ...itens]); setNovo(''); campo.current?.focus();
  };
  const alternar = (id) => gravar(itens.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  const limparComprados = async () => { if (await perguntar('Remover da lista os itens já comprados?')) gravar(itens.filter((i) => !i.done)); };
  const apagar = async (id) => { if (await perguntar('Apagar este item da lista?')) { gravar(itens.filter((i) => i.id !== id)); setEdit(null); } };
  const guardarEdicao = () => {
    const nome = edit.name.trim(); if (!nome) return setAviso('Escreva o nome do item.');
    gravar(itens.map((i) => (i.id === edit.id ? { ...i, name: nome, qty: edit.qty, price: num(edit.price), note: edit.note.trim() } : i))); setEdit(null);
  };
  const partilhar = async () => {
    const por = itens.filter((i) => !i.done), total = totalPorComprar(itens);
    const text = 'Lista de compras (Sokofy)\n' + por.map((i) => '- ' + (i.qty > 1 ? i.qty + '× ' : '') + i.name + (i.note ? ` (${i.note})` : '') + (i.price ? ' — ' + mt(i.price * i.qty) : '')).join('\n') + (total ? '\nTotal estimado: ' + mt(total) : '');
    try { if (navigator.share) { await navigator.share({ title: 'Lista de compras', text }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); setAviso('Lista copiada.'); } catch { setAviso('Não foi possível partilhar nem copiar a lista.'); }
  };

  const por = itens.filter((i) => !i.done), feitos = itens.filter((i) => i.done);
  const pct = itens.length ? Math.round((feitos.length / itens.length) * 100) : 0;
  const Linha = ({ i }) => (
    <div className={'sl-it' + (i.done ? ' done' : '')}>
      <button type="button" className="sl-ck" aria-label={i.done ? 'Marcar como por comprar' : 'Marcar como comprado'} onClick={() => alternar(i.id)}><Tick /></button>
      <div className="sl-main" role="button" tabIndex={0} onClick={() => setEdit({ ...i, price: i.price || '' })} onKeyDown={(e) => e.key === 'Enter' && setEdit({ ...i, price: i.price || '' })}>
        <b>{i.name}{i.qty > 1 && <span className="sl-q">×{i.qty}</span>}</b>{i.note && <small>{i.note}</small>}
      </div>
      {!!i.price && <span className="sl-pr">{mt(i.price * (i.qty || 1))}</span>}
      {!i.done && <Link className="sl-go" aria-label={`Procurar ${i.name} no Sokofy`} href={`/pesquisa?q=${encodeURIComponent(i.name)}`}><Lupa /></Link>}
    </div>
  );

  return (
    <div>
      {!!itens.length && (
        <div className="sl-sum"><small>Total estimado por comprar</small><b>{mt(totalPorComprar(itens))}</b>
          <div className="sl-bar"><i style={{ width: pct + '%' }} /></div><div className="sl-sub">{feitos.length} de {itens.length} comprados</div></div>
      )}
      {aviso && <p className="nx-erro" role="alert">{aviso}</p>}
      <form className="sl-add" onSubmit={(e) => { e.preventDefault(); adicionar(novo); }}>
        <input ref={campo} className="input" maxLength={60} autoComplete="off" placeholder="Adicionar item (ex.: Camisa M)" aria-label="Adicionar item (ex.: Camisa M)" value={novo} onChange={(e) => setNovo(e.target.value)} />
        <button type="submit" className="btn btn-primary" aria-label="Adicionar">+</button>
      </form>
      {!itens.length && (<>
        <div className="empty"><h3>A sua lista está vazia.</h3><p>Escreva o que precisa de comprar. Depois, toque na lupa para procurar no Sokofy.</p></div>
        <div className="sl-chips">{SUGESTOES.map((x) => <button key={x} type="button" className="sl-chip" onClick={() => adicionar(x)}>+ {x}</button>)}</div>
      </>)}
      {!!por.length && <><div className="sl-h"><span>Por comprar · {por.length}</span></div>{por.map((i) => <Linha key={i.id} i={i} />)}</>}
      {!!feitos.length && <><div className="sl-h"><span>Comprados · {feitos.length}</span><button type="button" onClick={limparComprados}>Limpar comprados</button></div>{feitos.map((i) => <Linha key={i.id} i={i} />)}</>}
      {!!itens.length && <div className="sl-foot"><button type="button" className="btn btn-ghost" onClick={partilhar}>Partilhar lista</button></div>}

      {edit && (
        <Camada titulo="Editar item" fechar={() => setEdit(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="sl-l">Item *<input className="input" maxLength={60} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <div className="sl-l">Quantidade
              <div className="sl-step"><button type="button" aria-label="Menos" onClick={() => setEdit({ ...edit, qty: Math.max(1, edit.qty - 1) })}>−</button><b>{edit.qty}</b><button type="button" aria-label="Mais" onClick={() => setEdit({ ...edit, qty: Math.min(99, edit.qty + 1) })}>+</button></div></div>
            <label className="sl-l">Preço estimado por unidade (MT, opcional)<input className="input" inputMode="decimal" placeholder="0" aria-label="0" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /></label>
            <label className="sl-l">Nota (opcional)<input className="input" maxLength={80} placeholder="Ex.: tamanho, cor, marca" aria-label="Ex.: tamanho, cor, marca" value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
            <div className="sl-foot"><button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={() => apagar(edit.id)}>Apagar</button><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancelar</button><button type="button" className="btn btn-primary" onClick={guardarEdicao}>Guardar</button></div>
          </div>
        </Camada>
      )}
    </div>
  );
}
