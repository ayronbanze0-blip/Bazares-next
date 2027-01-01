'use client';
// "Opções" por objecto: encomenda, loja e perfil. Cada opção abre a folha seguinte.
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { LONGAS } from '@/components/FolhasLongas';
import { FUNCOES } from '@/components/FolhasFuncoes';
import FolhaPartilhar from '@/components/social/FolhaPartilhar';
import { FolhaDenuncia, FolhaBloquear } from '@/components/social/Moderacao';
import { abrirFerramentas } from '@/components/FolhasFerramentas';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { ESTADOS } from '@/lib/encomendas';

const e = encodeURIComponent;
const data = (v) => (v ? new Date(v).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' }) : '');

function usePedido(caminho, tirar) {
  const [r, setR] = useState({ d: null, erro: '' });
  useEffect(() => {
    request('GET', caminho).then((x) => setR({ d: tirar(x?.data), erro: '' })).catch((x) => setR({ d: null, erro: x?.message || 'Não foi possível carregar.' }));
  }, [caminho]);
  return r;
}
const Estado = ({ erro }) => <p className="u-caption" role="status">{erro || 'A carregar…'}</p>;

function useConversa() {
  const router = useRouter(), { user } = useSession();
  const [aviso, setAviso] = useState('');
  const falar = async (id) => {
    if (!user) { setAviso('Entre na sua conta para enviar mensagens.'); return; }
    try { const r = await request('GET', `/chat/with/${e(id)}`); const c = r?.data?.chat || r?.data; if (!c?.id) throw new Error(); router.push(`/conversas/${c.id}`); }
    catch { setAviso('A conversa não abriu. Tente outra vez.'); }
  };
  return [falar, aviso];
}

function Encomenda({ p, abrir }) {
  const { user } = useSession(), [falar, aviso] = useConversa();
  const { d: o, erro } = usePedido(`/orders/${e(p.id)}`, (x) => x?.order || x);
  if (!o) return <Estado erro={erro} />;
  const outro = [o.sellerId, o.buyerId].find((x) => x && x !== user?.id);
  return (<>
    <p className="u-caption" role="status">{aviso || ESTADOS[o.status] || o.status}</p>
    <Grupo>
      <Item ico="clock" t="Acompanhar" d="Histórico do pedido" onClick={() => abrir('historico', p)} />
      {outro && <Item ico="send" t="Enviar mensagem" onClick={() => falar(outro)} />}
      <Item ico="support" t="Preciso de ajuda" d="Falar com o suporte" href="/suporte" />
      <Item ico="box" t="Conferir o que recebi" onClick={() => abrir('conferir', p)} />
      <Item ico="tools" t="Ferramentas e guias" d="Ao receber, evitar burlas" onClick={abrirFerramentas} />
    </Grupo>
  </>);
}

function Historico({ p }) {
  const { d, erro } = usePedido(`/orders/${e(p.id)}/timeline`, (t) => (Array.isArray(t) ? t : t?.timeline || t?.events || []));
  if (!d) return <Estado erro={erro} />;
  if (!d.length) return <p className="u-caption">Ainda não há movimentos.</p>;
  return <Grupo>{d.map((t, i) => <Item key={i} ico="pulse" t={t.label || ESTADOS[t.status || t.to] || t.status || t.to || t.title} d={data(t.at || t.createdAt)} />)}</Grupo>;
}

function Loja({ p, abrir }) {
  const [falar, aviso] = useConversa(), [f, setF] = useState('');
  const { d: b, erro } = usePedido(`/bazars/${e(p.id)}`, (x) => x?.bazar);
  if (!b) return <Estado erro={erro} />;
  const dono = b.sellerId || b.seller?.id;
  return (<>
    <p><b>{b.name}</b><br /><span className="u-caption">{b.verified ? 'Loja verificada' : 'Loja ainda não verificada'}</span></p>
    <p className="u-caption" role="status">{aviso}</p>
    <Grupo>
      <Item ico="info" t="Posso confiar nesta loja?" onClick={() => abrir('confiar', p)} />
      <Item ico="info" t="Sobre a loja" onClick={() => abrir('sobre', { texto: b.description })} />
      <Item ico="star" t="Avaliações" onClick={() => abrir('avaliacoes', p)} />
      {dono && <Item ico="send" t="Enviar mensagem" onClick={() => falar(dono)} />}
      <Item ico="share" t="Partilhar" onClick={() => setF('partilhar')} />
      <Item ico="flag" t="Denunciar" onClick={() => setF('denunciar')} />
    </Grupo>
    {f === 'partilhar' && <FolhaPartilhar url={`${location.origin}/loja/${p.id}`} titulo={b.name} fechar={() => setF('')} />}
    {f === 'denunciar' && <FolhaDenuncia tipo="BAZAR" id={b.id} fechar={() => setF('')} />}
  </>);
}

const Sobre = ({ p }) => <p className="u-white-space_pre-wrap">{p.texto || 'A loja ainda não escreveu uma descrição.'}</p>;

function Avaliacoes({ p }) {
  const { d, erro } = usePedido(`/bazars/${e(p.id)}/reviews`, (x) => (Array.isArray(x) ? x : x?.items || x?.reviews || []));
  if (!d) return <Estado erro={erro} />;
  if (!d.length) return <p className="u-caption">Ainda não há avaliações.</p>;
  return d.map((r, i) => <div key={r.id || i} className="u-margin-bottom_12px"><b>{r.rating} de 5</b><p className="u-margin_2px_0">{r.comment}</p><span className="u-caption">{data(r.createdAt)}</span></div>);
}

function Perfil({ p }) {
  const { user } = useSession(), [falar, aviso] = useConversa(), [f, setF] = useState('');
  return (<>
    <p className="u-caption" role="status">{aviso}</p>
    <Grupo>
      <Item ico="send" t="Enviar mensagem" onClick={() => falar(p.id)} />
      <Item ico="share" t="Partilhar perfil" onClick={() => setF('partilhar')} />
      {user && <Item ico="slash" t="Bloquear" onClick={() => setF('bloquear')} />}
      <Item ico="flag" t="Denunciar" onClick={() => setF('denunciar')} />
    </Grupo>
    {f === 'partilhar' && <FolhaPartilhar url={`${location.origin}/pessoa/${p.id}`} fechar={() => setF('')} />}
    {f === 'bloquear' && <FolhaBloquear userId={p.id} fechar={() => setF('')} feito={() => setF('')} />}
    {f === 'denunciar' && <FolhaDenuncia tipo="USER" id={p.id} fechar={() => setF('')} />}
  </>);
}

const ECRAS = {
  ...FUNCOES,
  ...LONGAS,
  encomendas: { titulo: 'Opções da encomenda', C: Encomenda },
  loja: { titulo: 'Opções da loja', C: Loja },
  pessoa: { titulo: 'Opções do perfil', C: Perfil },
  historico: { titulo: 'Acompanhar', C: Historico },
  sobre: { titulo: 'Sobre a loja', C: Sobre },
  avaliacoes: { titulo: 'Avaliações', C: Avaliacoes },
};

export default function FolhasContexto() {
  const rota = usePathname(), { user } = useSession(), [abrir, folhas] = useCadeia(ECRAS, { chave: `contexto:${user?.id || 'anon'}:${rota}` });
  const m = /^\/(encomendas|loja|pessoa|produto)\/([^/]+)$/.exec(rota);
  const procura = ['/', '/explorar', '/produtos', '/favoritos', '/carrinho'].includes(rota);
  const venda = ['/meu-bazar', '/meus-produtos', '/dashboard', '/business'].includes(rota);
  const mostrar = !folhas.length && ((procura && user) || (venda && user) || (m && !(m[1] === 'pessoa' && decodeURIComponent(m[2]) === user?.id)));
  const tocar = () => {
    if (procura) abrir('comprar');
    else if (venda) abrir('vender');
    else abrir(m[1] === 'produto' ? 'perguntar' : m[1], { id: decodeURIComponent(m[2]) });
  };
  return (<>
    {mostrar && <button type="button" className="btn btn-primary fl-accao" onClick={tocar}>{procura ? 'Ajuda a comprar' : venda ? 'Ajuda a vender' : m[1] === 'produto' ? 'Perguntar' : 'Opções'}</button>}
    {folhas}
  </>);
}
