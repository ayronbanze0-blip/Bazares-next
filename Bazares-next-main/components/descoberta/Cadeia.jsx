'use client';
// Cadeia de uma só direcção: Comunidade (A) → Convidar (B) → Pessoa (C) → Produto (D) → …
// Nunca volta a oferecer uma folha que já está no caminho; para trás só com a seta.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import { E } from '@/lib/endpoints';
import { TX, dataLonga } from '@/lib/dinheiro';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';

const lista = (r) => (Array.isArray(r) ? r : [r, r?.data].flatMap((o) => Object.values(o || {})).find(Array.isArray) || []);
const um = (r) => r?.product || r?.user || r?.data?.product || r?.data?.user || r?.data || r || {};
const foto = (x) => { const f = x.images?.[0] ?? x.avatarUrl ?? x.imageUrl; return typeof f === 'string' ? f : f?.url; };
const pessoa = (x) => { const u = x?.friend || x?.user || x?.author || x?.seller || x; return u?.id && { t: 'pessoa', id: u.id, nome: u.name || u.username || 'Pessoa', img: foto(u) }; };
const produto = (p) => p?.id && { t: 'produto', id: p.id, nome: p.name || p.title || 'Produto', img: foto(p), extra: p.price != null ? `${Number(p.price).toLocaleString('pt-MZ')} MT` : '' };
const mt = (v) => `${Number(v).toLocaleString('pt-MZ')} MT`;
const movimento = (m) => m?.id && { t: 'movimento', id: m.id, nome: TX[m.type] || m.description || 'Movimento', extra: m.amount != null ? mt(m.amount) : '' };
const tentar = (f) => Promise.resolve().then(f).catch(() => null);

async function ler(n) {
  if (n.t === 'bloqueados') {
    const r = await E.users.getBlocked();
    return [['Contas bloqueadas', lista(r).map(pessoa).map((u) => u && { ...u, acao: { rotulo: 'Desbloquear', feito: 'Desbloqueado', run: () => request('DELETE', `/users/${encodeURIComponent(u.id)}/block`) } })]];
  }
  if (n.t === 'vistas') { const r = await E.seller.getViewsSummary(); return [['Mais vistos', lista(r).map((x) => { const p = produto({ ...(x.product || x), id: x.product?.id || x.productId || x.id }); return p && { ...p, dono: true }; })]]; }
  if (n.t === 'compras') { const r = await E.orders.getMine(); return [['As tuas compras', lista(r).map((o) => o?.id && { t: 'encomenda', id: o.id, nome: o.items?.[0]?.product?.name || o.product?.name || 'Encomenda', extra: o.status || '' })]]; }
  if (n.t === 'encomenda') {
    const r = await request('GET', `/orders/${encodeURIComponent(n.id)}`), d = r?.data?.order || r?.data || {};
    return [['Vendedor', [pessoa(d.seller || d.bazar?.owner)]], ['Produtos', (d.items || []).map((i) => produto(i.product))]];
  }
  if (n.t === 'membros') { const r = await E.groups.getMembers(n.id); return [['Membros', lista(r).map(pessoa)]]; }
  if (n.t === 'movimentos') { const r = await request('GET', '/wallet/me', { params: { limit: 30 } }); return [['Recentes', (r?.data?.transactions || []).map(movimento)]]; }
  if (n.t === 'movimento') {
    const r = await request('GET', `/wallet/transactions/${encodeURIComponent(n.id)}`), d = r?.data?.transaction || r?.data || {};
    const info = [d.createdAt && dataLonga(d.createdAt), d.description].filter(Boolean);
    return [['Com', [pessoa(d.counterparty || d.recipient || d.sender)]], ['Detalhe', info.map((x, i) => ({ t: 'info', id: i, nome: x }))]];
  }
  if (n.t === 'convidar') { const r = await E.friends.getList(); return [['Os teus amigos', lista(r).map(pessoa)]]; }
  if (n.t === 'pessoa') { const r = await tentar(() => E.users.getProducts(n.id)); return [['À venda', lista(r).map(produto)]]; }
  const [p, c] = await Promise.all([tentar(() => E.products.getById(n.id)), tentar(() => E.products.getComments(n.id))]);
  const d = um(p);
  return [['Vendido por', [pessoa(d.seller || d.user)]], ['Quem comentou', lista(c).map(pessoa)]];
}

function Convite({ amigo, grupo }) {
  const [estado, setEstado] = useState('');
  const enviar = async () => {
    setEstado('A enviar…');
    try {
      const r = await request('GET', `/chat/with/${encodeURIComponent(amigo.id)}`), c = r?.data?.chat || r?.data;
      await request('POST', `/chat/${encodeURIComponent(c.id)}/messages`, { body: { text: `Junta-te a ${grupo.nome}: ${grupo.url}`, clientMessageId: crypto.randomUUID() } });
      setEstado('Enviado');
    } catch { setEstado('Tentar de novo'); }
  };
  return <button type="button" className="cd-btn" onClick={enviar} disabled={estado === 'Enviado' || estado === 'A enviar…'}>{estado || 'Convidar'}</button>;
}

function Accao({ acao }) {
  const [estado, setEstado] = useState('');
  const correr = () => { setEstado('A tratar…'); acao.run().then(() => setEstado(acao.feito)).catch(() => setEstado('Tentar de novo')); };
  return <button type="button" className="cd-ir" onClick={correr} disabled={estado === acao.feito || estado === 'A tratar…'}>{estado || acao.rotulo}</button>;
}

export function Entrada({ rotulo, inicio }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="cd-entrada" onClick={() => setAberta(true)}><span>{rotulo}</span><Icone n="chevronRight" s={16} /></button>
      {aberta && <Cadeia inicio={inicio} fechar={() => setAberta(false)} />}
    </>
  );
}

function Folha({ no, caminho, grupo, abrir }) {
  const [sec, setSec] = useState(null);
  useEffect(() => { let vivo = true; ler(no).then((r) => vivo && setSec(r)).catch(() => vivo && setSec(false)); return () => { vivo = false; }; }, [no]);
  if (sec === null) return <p className="u-caption" role="status">A carregar…</p>;
  if (sec === false) return <p className="u-caption">Não foi possível carregar. Confirma a sessão e a ligação.</p>;
  const vistos = new Set(caminho.map((x) => `${x.t}${x.id}`)); // o que já está no caminho não reaparece
  const visiveis = sec.map(([t, l]) => [t, l.filter((x) => x && !vistos.has(`${x.t}${x.id}`))]).filter(([, l]) => l.length);
  return (
    <div className="cd">
      {no.img && no.t !== 'convidar' ? <img className="cd-capa" src={cld(no.img, 640)} alt="" /> : null}
      {no.extra ? <p className="cd-preco">{no.extra}</p> : null}
      {no.t === 'pessoa' && grupo ? <Convite amigo={no} grupo={grupo} /> : null}
      {no.t === 'pessoa' ? <Link className="cd-ir" href={`/conversas/com/${no.id}`}>Conversar</Link> : null}
      {no.acao ? <Accao acao={no.acao} /> : null}
      {no.dono ? <><Link className="cd-ir" href={`/meus-produtos/${no.id}/editar`}>Editar</Link><Link className="cd-ir" href="/promote">Promover</Link></> : null}
      {no.t === 'encomenda' ? <Link className="cd-ir" href={`/encomendas/${no.id}`}>Acompanhar e avaliar</Link> : null}
      {no.t === 'produto' && !no.dono ? <Link className="cd-ir" href={`/produto/${no.id}`}>Ver e comprar</Link> : null}
      {no.t === 'movimentos' ? <Link className="cd-ir" href="/carteira/historico">Histórico completo</Link> : null}
      {visiveis.map(([titulo, l]) => (
        <section key={titulo}><h4>{titulo}</h4>
          {l.map((x) => (
            <div key={`${x.t}${x.id}`} className="cd-linha">
              <button type="button" disabled={x.t === 'info'} onClick={() => abrir(x)}>
                {x.img ? <img src={cld(x.img, 96)} alt="" /> : <span className="cd-ico"><Icone n={{ produto: 'bag', movimento: 'wallet', encomenda: 'box', info: 'clock' }[x.t] || 'user'} s={18} /></span>}
                <span>{x.nome}{x.extra ? <small>{x.extra}</small> : null}</span>
              </button>
              {no.t === 'convidar' ? <Convite amigo={x} grupo={grupo} /> : x.t === 'info' ? null : <Icone n="chevronRight" s={16} />}
            </div>
          ))}
        </section>
      ))}
      {visiveis.length ? null : <p className="u-caption">Ainda não há nada aqui.</p>}
    </div>
  );
}

export default function Cadeia({ grupo, inicio = { t: 'convidar', id: '', nome: 'Convidar amigos' }, fechar }) {
  const [pilha, setPilha] = useState([inicio]);
  const rota = usePathname(), [origem] = useState(rota);
  useEffect(() => { if (rota !== origem) fechar(); }, [rota, origem, fechar]); // seguiu para outro ecrã
  const abrir = (x) => setPilha((v) => [...v, x]);
  return pilha.map((n, i) => (
    <Camada key={`${i}${n.t}${n.id}`} cheia titulo={n.nome} fechar={i ? () => setPilha((v) => v.slice(0, i)) : fechar}>
      <Folha no={n} caminho={pilha.slice(0, i + 1)} grupo={grupo} abrir={abrir} />
    </Camada>
  ));
}
