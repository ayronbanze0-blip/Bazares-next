'use client';
import { usePathname } from 'next/navigation';
// O lado de quem compra, em folhas encadeadas: encomendas, gastos, lojas onde comprou e comprar de novo.
// Só dados das encomendas da própria conta; o limite de gastos fica no telemóvel.
import { useEffect, useState } from 'react';
import { useCadeia, Grupo, Item, Numeros, Nada, Texto, Chips, Num, Dados } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { mt, plural, timeAgo } from '@/lib/format';
import { ESTADOS } from '@/lib/encomendas';

const MINHAS = '/orders/mine?limit=200';
const EM_CURSO = ['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA'];
const LISTAS = { curso: ['A caminho', (o) => EM_CURSO.includes(o.status)], recebidas: ['Recebidas', (o) => o.status === 'ENTREGUE'], canceladas: ['Canceladas', (o) => o.status === 'CANCELADA'] };
const ref = (o) => `#${String(o.id).slice(0, 8).toUpperCase()}`;
const nome = (i) => i.name || i.product?.name || 'Produto';
const soma = (l) => l.reduce((s, o) => s + Number(o.total || 0), 0);
const recebidas = (d) => (d.orders || []).filter(LISTAS.recebidas[1]);
const loja = (o) => ({ id: o.bazarId || o.bazar?.id || o.sellerId, nome: o.bazar?.name || o.seller?.name || o.sellerName || 'Loja' });
const linha = (abrir) => (o) => <Item key={o.id} ico="box" t={`${ref(o)} · ${(o.items || []).map(nome)[0] || 'Encomenda'}`} d={`${ESTADOS[o.status] || o.status} · ${timeAgo(o.createdAt)}`} v={mt(o.total)} onClick={() => abrir('compra', { o })} />;

function artigos(encomendas) {
  const m = new Map();
  encomendas.forEach((o) => (o.items || []).forEach((i) => {
    const id = i.productId || i.product?.id;
    if (!id) return;
    const x = m.get(id) || { id, nome: nome(i), preco: i.price, qtd: 0 };
    x.qtd += i.qty || 1; m.set(id, x);
  }));
  return [...m.values()].sort((a, b) => b.qtd - a.qtd);
}
const linhaArtigo = (a) => <Item key={a.id} ico="box" t={a.nome} d={`Comprou ${plural(a.qtd, 'unidade')}`} v={mt(a.preco || 0)} href={`/produto/${a.id}`} />;

const Centro = ({ abrir }) => <Dados de={MINHAS}>{(d) => {
  const l = d.orders || [];
  if (!l.length) return <><Nada>Ainda não fez compras.</Nada><Grupo><Item ico="search" t="Explorar produtos" href="/explorar" /></Grupo></>;
  return <>
    <Numeros n={[[l.filter(LISTAS.curso[1]).length, 'A caminho'], [mt(soma(recebidas(d))), 'Gasto em compras recebidas']]} />
    <Grupo t="Encomendas">{Object.entries(LISTAS).map(([k, [t, fn]]) => <Item key={k} ico={k === 'canceladas' ? 'close' : k === 'curso' ? 'box' : 'check'} t={t} v={l.filter(fn).length} onClick={() => abrir('lista', { k })} />)}</Grupo>
    <Grupo t="O meu historial">
      <Item ico="pulse" t="Quanto gastei" d="Por período" onClick={() => abrir('gastos')} />
      <Item ico="store" t="Lojas onde comprei" onClick={() => abrir('lojas')} />
      <Item ico="cart" t="Comprar de novo" onClick={() => abrir('denovo')} />
      <Item ico="wallet" t="Limite de gastos do mês" d="Um aviso só seu" onClick={() => abrir('limite')} />
    </Grupo>
  </>;
}}</Dados>;

const Lista = ({ p: { k }, abrir }) => <Dados de={MINHAS}>{(d) => { const l = (d.orders || []).filter(LISTAS[k][1]); return l.length ? <Grupo>{l.map(linha(abrir))}</Grupo> : <Nada>Nada para mostrar.</Nada>; }}</Dados>;
const Compra = ({ p: { o } }) => <>
  <Numeros n={[[mt(o.total), 'Total'], [ESTADOS[o.status] || o.status, 'Estado']]} />
  <Grupo t="Artigos">{(o.items || []).map((i, n) => <Item key={i.id || n} ico="box" t={nome(i)} d={`${i.qty || 1} × ${mt(i.price || 0)}`} href={i.productId ? `/produto/${i.productId}` : undefined} />)}</Grupo>
  <Grupo>{o.address && <Item ico="pin" t="Morada" d={o.address} />}<Item ico="clipboard" t="Acompanhar, pagar ou pedir ajuda" href={`/encomendas/${o.id}`} /></Grupo>
</>;

function Gastos({ abrir }) {
  const [dias, setDias] = useState('30');
  return <><Chips opcoes={[['30', '30 dias'], ['90', '90 dias'], ['365', '1 ano'], ['0', 'Tudo']]} valor={dias} mudar={setDias} /><Dados de={MINHAS}>{(d) => {
    const l = recebidas(d).filter((o) => !Number(dias) || Date.now() - new Date(o.createdAt) < Number(dias) * 864e5);
    return <><Numeros n={[[mt(soma(l)), 'Gasto'], [l.length, 'Encomendas recebidas'], [mt(l.length ? Math.round(soma(l) / l.length) : 0), 'Média por encomenda']]} />
      {l.length ? <Grupo>{l.map(linha(abrir))}</Grupo> : <Nada>Sem compras neste período.</Nada>}
      {(d.orders || []).length >= 200 && <Texto>Contam as 200 encomendas mais recentes.</Texto>}</>;
  }}</Dados></>;
}

const Lojas = ({ abrir }) => <Dados de={MINHAS}>{(d) => {
  const m = new Map();
  recebidas(d).forEach((o) => { const b = loja(o); if (!b.id) return; const x = m.get(b.id) || { ...b, l: [] }; x.l.push(o); m.set(b.id, x); });
  const l = [...m.values()].sort((a, b) => soma(b.l) - soma(a.l));
  return l.length ? <Grupo>{l.map((x) => <Item key={x.id} ico="store" t={x.nome} d={plural(x.l.length, 'encomenda')} v={mt(soma(x.l))} onClick={() => abrir('loja', { id: x.id, nome: x.nome })} />)}</Grupo> : <Nada>Ainda não recebeu compras.</Nada>;
}}</Dados>;
const Loja = ({ p: { id }, abrir }) => <Dados de={MINHAS}>{(d) => {
  const l = recebidas(d).filter((o) => loja(o).id === id);
  return <><Numeros n={[[mt(soma(l)), 'Gasto nesta loja'], [l.length, 'Encomendas']]} />
    <Grupo t="O que comprou">{artigos(l).map(linhaArtigo)}</Grupo>
    <Grupo t="Encomendas">{l.map(linha(abrir))}</Grupo></>;
}}</Dados>;

const DeNovo = () => <Dados de={MINHAS}>{(d) => { const l = artigos(recebidas(d)); return l.length ? <><Grupo>{l.map(linhaArtigo)}</Grupo><Texto>Os preços são os de quando comprou.</Texto></> : <Nada>Ainda não recebeu compras.</Nada>; }}</Dados>;

function Limite() {
  const { user } = useSession(), k = `bz_limite_${user?.id || 'anon'}`;
  const [v, setV] = useState(() => { try { return localStorage.getItem(k) || ''; } catch { return ''; } });
  const mudar = (x) => { setV(x); try { localStorage.setItem(k, x); } catch {} };
  return <><Num rotulo="Quero gastar no máximo por mês (MT)" valor={v} mudar={mudar} /><Dados de={MINHAS}>{(d) => {
    const agora = new Date(), mes = (o) => { const x = new Date(o.createdAt); return x.getMonth() === agora.getMonth() && x.getFullYear() === agora.getFullYear(); };
    const gasto = soma((d.orders || []).filter((o) => o.status !== 'CANCELADA' && mes(o))), limite = Number(v) || 0;
    return <><Numeros n={[[mt(gasto), 'Encomendado este mês'], [limite ? mt(Math.max(0, limite - gasto)) : '—', 'Ainda pode gastar']]} />
      {limite > 0 && <><div className="fl-barra"><i style={{ width: `${Math.min(100, (gasto / limite) * 100)}%` }} /></div>{gasto > limite && <Texto>Passou o seu limite em {mt(gasto - limite)}.</Texto>}</>}</>;
  }}</Dados><Texto>Guardado só neste telemóvel. Não bloqueia compras.</Texto></>;
}

const ECRAS = {
  centro: { titulo: 'As minhas compras', C: Centro }, lista: { titulo: (p) => LISTAS[p.k][0], C: Lista }, compra: { titulo: (p) => `Encomenda ${ref(p.o)}`, C: Compra },
  gastos: { titulo: 'Quanto gastei', C: Gastos }, lojas: { titulo: 'Lojas onde comprei', C: Lojas }, loja: { titulo: (p) => p.nome, C: Loja },
  denovo: { titulo: 'Comprar de novo', C: DeNovo }, limite: { titulo: 'Limite do mês', C: Limite },
};
export const abrirCompras = () => window.dispatchEvent(new Event('sokofy:compras'));

export default function FolhasCompras() {
  const { user } = useSession();
  const caminho = usePathname();
  const [abrir, folhas] = useCadeia(ECRAS, { chave: user?.id && `compras:${user.id}:${caminho}` });
  useEffect(() => {
    const f = () => abrir('centro');
    window.addEventListener('sokofy:compras', f);
    return () => window.removeEventListener('sokofy:compras', f);
  });
  return user ? <>{folhas}</> : null;
}
