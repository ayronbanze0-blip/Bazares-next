'use client';
// Folhas do dia a dia: resumo, calculadora de preço, respostas rápidas, tarefas e vistos recentemente.
// Só dados reais (API) ou o que a própria pessoa escreve (guardado no telemóvel, por conta).
import { abrirColeccoes } from '@/components/FolhasPost';
import { abrirCompras } from '@/components/FolhasCompras';
import { abrirFerramentas } from '@/components/FolhasFerramentas';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { ESTADOS } from '@/lib/encomendas';

const ler = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const mt = (v) => `${Number(v || 0).toLocaleString('pt-MZ', { maximumFractionDigits: 2 })} MT`;
const emCurso = (o) => !['ENTREGUE', 'CANCELADA'].includes(o.status);
let chaveDe = (n) => `bz_dia_${n}`;

function useGuardado(nome) {
  const k = chaveDe(nome);
  const [v, setV] = useState(() => ler(k));
  return [v, (n) => { setV(n); gravar(k, n); }];
}

function Hoje({ abrir }) {
  const [d, setD] = useState(null);
  const carregar = () => {
    setD(null);
    const pedir = (p, f) => request('GET', p).then((r) => f(r?.data || {})).catch(() => null); // null = falhou
    Promise.all([
      pedir('/wallet/summary', (x) => x.available ?? x.balance ?? null),
      pedir('/orders/mine', (x) => (x.orders || []).filter(emCurso)),
      pedir('/orders/received', (x) => (x.orders || []).filter(emCurso)),
      pedir('/notifications', (x) => (x.notifications || []).filter((n) => !(n.read || n.isRead))),
    ]).then(([saldo, compras, vendas, novas]) => setD({ saldo, compras, vendas, novas }));
  };
  useEffect(carregar, []);
  const n = (l) => (l ? String(l.length) : '—');
  return (<>
    {!d ? <p className="u-caption" role="status">A carregar o seu dia…</p> : <>
      <Grupo t="Agora">
        <Item ico="wallet" t="Saldo disponível" v={d.saldo == null ? '—' : mt(d.saldo)} href="/carteira" />
        <Item ico="bag" t="Vendas por tratar" v={n(d.vendas)} onClick={() => abrir('encomendas', { l: d.vendas || [] })} />
        <Item ico="box" t="Compras a caminho" v={n(d.compras)} onClick={() => abrir('encomendas', { l: d.compras || [] })} />
        <Item ico="bell" t="Notificações por ler" v={n(d.novas)} href="/notificacoes" />
      </Grupo>
      {Object.values(d).includes(null) && <button type="button" className="btn btn-outline btn-block" onClick={carregar}>Tentar carregar o que falhou</button>}
    </>}
    <Grupo t="Ferramentas">
      <Item ico="box" t="As minhas compras" d="Gastos, lojas e comprar de novo" onClick={abrirCompras} />
      <Item ico="bookmark" t="As minhas colecções" d="Publicações e reels guardados" onClick={abrirColeccoes} />
      <Item ico="tools" t="Todas as ferramentas" d="Calculadoras, mensagens, guias e registos" onClick={abrirFerramentas} />
      <Item ico="tag" t="Calcular preço de venda" d="Custo, entrega, taxa e lucro" onClick={() => abrir('preco')} />
      <Item ico="chat" t="Respostas rápidas" d="Copie e cole nas conversas" onClick={() => abrir('respostas')} />
      <Item ico="clipboard" t="Tarefas de hoje" onClick={() => abrir('tarefas')} />
      <Item ico="clock" t="Vistos recentemente" d="Produtos e lojas que abriu" onClick={() => abrir('vistos')} />
    </Grupo>
  </>);
}

function Encomendas({ p }) {
  if (!p.l.length) return <p className="u-caption">Nada pendente aqui.</p>;
  return <Grupo>{p.l.map((o) => <Item key={o.id} ico="store" t={`Encomenda ${String(o.id).slice(-6)}`} d={ESTADOS[o.status] || o.status} href={`/encomendas/${o.id}`} />)}</Grupo>;
}

function Preco() {
  const [f, setF] = useState({ custo: '', entrega: '', taxa: '', lucro: '' });
  const x = (k) => Math.max(0, Number(String(f[k]).replace(',', '.')) || 0);
  const base = x('custo') + x('entrega'), alvo = base * (1 + x('lucro') / 100), taxa = x('taxa');
  const preco = taxa < 100 ? Math.ceil(alvo / (1 - taxa / 100)) : 0;
  return (<>
    {[['custo', 'Custo do produto (MT)'], ['entrega', 'Entrega e embalagem (MT)'], ['taxa', 'Taxa cobrada na venda (%)'], ['lucro', 'Lucro sobre o custo (%)']].map(([k, t]) => (
      <label key={k} data-sem-aviso="" style={{ display: 'block', marginBottom: 10 }}>{t}<input className="input" style={{ width: '100%' }} inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
    ))}
    {base > 0 && taxa < 100 && <Grupo t="Resultado"><Item ico="wallet" t="Venda por" v={mt(preco)} /><Item ico="pulse" t="Fica com de lucro" v={mt(preco * (1 - taxa / 100) - base)} /></Grupo>}
    {taxa >= 100 && <p className="u-caption">A taxa tem de ser menor que 100%.</p>}
  </>);
}

function Lista({ nome, exemplo, accao }) {
  const [l, guardar] = useGuardado(nome);
  const [t, setT] = useState(''), [feito, setFeito] = useState('');
  const juntar = () => { if (t.trim()) { guardar([{ id: Date.now(), t: t.trim() }, ...l]); setT(''); } };
  const usar = async (i) => {
    if (accao === 'Feito') { guardar(l.filter((y) => y.id !== i.id)); return; }
    try { await navigator.clipboard.writeText(i.t); setFeito('Copiado'); } catch { setFeito('Não foi possível copiar. Toque e segure o texto.'); }
  };
  return (<>
    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><input className="input" style={{ flex: 1, minWidth: 0 }} value={t} placeholder={exemplo} aria-label={exemplo} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && juntar()} /><button type="button" className="btn btn-primary" onClick={juntar}>Juntar</button></div>
    <p className="u-caption" role="status">{feito}</p>
    {l.map((i) => <div key={i.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
      <span style={{ flex: 1, userSelect: 'text' }}>{i.t}</span>
      <button type="button" className="btn btn-sm btn-outline" onClick={() => usar(i)}>{accao}</button>
      {accao === 'Copiar' && <button type="button" className="btn btn-sm btn-ghost" onClick={() => guardar(l.filter((y) => y.id !== i.id))}>Apagar</button>}
    </div>)}
  </>);
}

function Vistos() {
  const [l, guardar] = useGuardado('vistos');
  if (!l.length) return <p className="u-caption">Abra um produto ou uma loja e aparece aqui.</p>;
  return (<><Grupo>{l.map((i) => <Item key={i.url} ico="store" t={i.t} href={i.url} />)}</Grupo><button type="button" className="btn btn-ghost btn-block" onClick={() => guardar([])}>Limpar histórico</button></>);
}

const ECRAS = {
  hoje: { titulo: 'O meu dia', C: Hoje },
  encomendas: { titulo: 'Encomendas em curso', C: Encomendas },
  preco: { titulo: 'Preço de venda', C: Preco },
  respostas: { titulo: 'Respostas rápidas', C: () => <Lista nome="respostas" accao="Copiar" exemplo="Ex.: Sim, ainda está disponível" /> },
  tarefas: { titulo: 'Tarefas de hoje', C: () => <Lista nome="tarefas" accao="Feito" exemplo="Ex.: Entregar o pedido da Ana" /> },
  vistos: { titulo: 'Vistos recentemente', C: Vistos },
};
export const abrirMeuDia = () => window.dispatchEvent(new Event('sokofy:dia'));

export default function FolhasDia() {
  const { user } = useSession(), rota = usePathname();
  const caminho = usePathname();
  const [abrir, folhas] = useCadeia(ECRAS, { chave: `FolhasDia:${caminho}` });
  chaveDe = (n) => `bz_dia_${user?.id || 'anon'}_${n}`;
  useEffect(() => {
    const f = () => abrir('hoje');
    window.addEventListener('sokofy:dia', f);
    return () => window.removeEventListener('sokofy:dia', f);
  });
  useEffect(() => { // regista produtos e lojas abertos (espera o título da página)
    if (!user || !/^\/(produto|loja)\/[^/]+$/.test(rota)) return undefined;
    const antes = setTimeout(() => {
      const t = ((document.querySelector('.fl-rota h1') || document.querySelector('#main h1'))?.textContent || '').trim(), k = chaveDe('vistos');
      if (t) gravar(k, [{ url: rota, t }, ...ler(k).filter((i) => i.url !== rota)].slice(0, 20));
    }, 2000);
    return () => clearTimeout(antes);
  }, [rota, user]);
  if (!user) return null;
  return (<>
    {rota === '/' && <button type="button" className="btn btn-primary fl-accao fl-accao--baixo" onClick={abrirMeuDia}>O meu dia</button>}
    {folhas}
  </>);
}
