'use client';
// Opções de um produto em folhas encadeadas (toque longo num cartão, ou "Opções" na página do produto).
import { AlertaPreco } from '@/components/Extras';
import { perguntasPara } from '@/lib/perguntas';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import FolhaPartilhar from '@/components/social/FolhaPartilhar';
import { FolhaDenuncia } from '@/components/social/Moderacao';
import AdicionarALista from '@/components/lista/AdicionarALista';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { NovoPedido } from '@/components/business/Pedidos';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

export const abrirOpcoesProduto = (href) => window.dispatchEvent(new CustomEvent('sokofy:produto', { detail: href }));

function Menu({ p: { slug }, abrir }) {
  const { user } = useSession(), feat = useFeatures();
  const [p, setP] = useState(null), [aviso, setAviso] = useState(''), [folha, setFolha] = useState('');
  useEffect(() => {
    request('GET', `/products/${encodeURIComponent(slug)}`).then((r) => setP(r?.data?.product || r?.data)).catch((e) => setAviso(e?.message || 'Não foi possível carregar o produto.'));
  }, [slug]);
  if (!p?.id) return <p className="u-caption" role="status">{aviso || 'A carregar…'}</p>;
  const guardar = async () => {
    if (!user) { setAviso('Entre na sua conta para guardar.'); return; }
    try { const r = await request('POST', `/products/${encodeURIComponent(p.id)}/favorite`); const f = r?.data?.isFavorite ?? !p.isFavorite; setP({ ...p, isFavorite: f }); setAviso(f ? 'Guardado nos favoritos' : 'Retirado dos favoritos'); }
    catch (e) { setAviso(e?.message || 'Não foi possível guardar.'); }
  };
  return (<>
    <p><b>{p.name}</b><br />{Number(p.price || 0).toLocaleString('pt-MZ')} MT</p>
    <p className="u-caption" role="status">{aviso}</p>
    <Grupo>
      {!location.pathname.startsWith('/produto/') && <Item ico="store" t="Ver o produto" href={`/produto/${p.slug || slug}`} />}
      <Item ico="wallet" t={p.isFavorite ? 'Retirar dos favoritos' : 'Guardar nos favoritos'} onClick={guardar} />
      {user?.id && p.sellerId !== user.id && (p.category?.name || p.category) === 'Serviços' && <Item ico="box" t="Pedir reserva ou orçamento" onClick={() => abrir('pedir', { p })} />}
      <Item ico="info" t="Ficha do produto" d="Detalhes e condições" onClick={() => abrir('ficha', { p })} />
      {user?.id && p.sellerId === user.id && <Item ico="edit" t="Editar" href={`/meus-produtos/${p.id}/editar`} />}
      {user?.id && p.sellerId === user.id && <Item ico="box" t="Duplicar" d="Novo anúncio com os mesmos dados, sem fotos" href={`/novo-produto?copiar=${p.id}`} />}
      {user?.id && p.sellerId === user.id && <Item ico="bars" t="Desempenho" d="Visualizações, vendas e stock" onClick={() => abrir('desempenho', { p })} />}
      {user?.id && p.sellerId === user.id && rotaVisivel(feat, '/promote') && <Item ico="arrowUpRight" t="Promover" d="Sokofy Promote" href="/promote" />}
      {user?.id && p.sellerId === user.id && rotaVisivel(feat, '/ads') && <Item ico="megaphone" t="Anunciar" d="Soko Ads" href="/ads" />}
      <Item ico="share" t="Partilhar" onClick={() => setFolha('partilhar')} />
      {p.sellerId && p.sellerId !== user?.id && <Item ico="chat" t="Perguntar ao vendedor" d="Perguntas prontas" onClick={() => abrir('perguntar', { p })} />}
      {p.bazar?.slug && <Item ico="store" t="Sobre esta loja" d={p.bazar.name} onClick={() => abrir('loja', { p })} />}
      <Item ico="edit" t="A minha nota" d="Só fica no seu telemóvel" onClick={() => abrir('nota', { id: p.id })} />
      <Item ico="flag" t="Denunciar" onClick={() => setFolha('denunciar')} />
    </Grupo>
    {p.sellerId !== user?.id && <AlertaPreco id={p.id} />}
    <AdicionarALista nome={p.name} preco={p.price} />
    {folha === 'partilhar' && <FolhaPartilhar url={`${location.origin}/produto/${p.slug || slug}`} titulo={p.name} tipo="PRODUCT" id={p.id} fechar={() => setFolha('')} />}
    {folha === 'denunciar' && <FolhaDenuncia tipo="PRODUCT" id={p.id} fechar={() => setFolha('')} />}
  </>);
}

function Perguntar({ p: { p } }) {
  const router = useRouter(), { user } = useSession();
  const [aviso, setAviso] = useState('');
  const enviar = async (texto) => {
    if (!user) { setAviso('Entre na sua conta para falar com o vendedor.'); return; }
    let copiado = true;
    try { await navigator.clipboard.writeText(`${texto} (${p.name})`); } catch { copiado = false; }
    try { const r = await request('GET', `/chat/with/${encodeURIComponent(p.sellerId)}`); const c = r?.data?.chat || r?.data; if (!c?.id) throw new Error(); router.push(`/conversas/${c.id}`); }
    catch { setAviso(copiado ? 'Pergunta copiada, mas a conversa não abriu. Tente outra vez.' : 'A conversa não abriu. Tente outra vez.'); }
  };
  return (<>
    <p className="u-caption">A pergunta é copiada; cole-a na conversa.</p>
    <p className="u-caption" role="status">{aviso}</p>
    <Grupo>{perguntasPara(p.category).map((t) => <Item key={t} ico="pulse" t={t} onClick={() => enviar(t)} />)}</Grupo>
  </>);
}

function Loja({ p: { p } }) {
  const [partilhar, setPartilhar] = useState(false);
  return (<>
    <p><b>{p.bazar.name}</b><br /><span className="u-caption">{p.bazar.verified ? 'Loja verificada' : 'Loja ainda não verificada'}</span></p>
    <Grupo>
      <Item ico="store" t="Abrir a loja" href={`/loja/${p.bazar.slug}`} />
      <Item ico="share" t="Partilhar a loja" onClick={() => setPartilhar(true)} />
    </Grupo>
    {partilhar && <FolhaPartilhar url={`${location.origin}/loja/${p.bazar.slug}`} titulo={p.bazar.name} fechar={() => setPartilhar(false)} />}
  </>);
}

function Nota({ p: { id } }) {
  const { user } = useSession(), chave = `bz_nota_${user?.id || 'anon'}_${id}`;
  const [t, setT] = useState(() => { try { return localStorage.getItem(chave) || ''; } catch { return ''; } });
  const mudar = (v) => { setT(v); try { localStorage.setItem(chave, v); } catch {} };
  return <textarea className="input u-width_100pc u-min-height_140px" data-sem-aviso="" aria-label="A minha nota" placeholder="Ex.: comparar com a outra loja antes de comprar" value={t} onChange={(e) => mudar(e.target.value)} />;
}

// Só mostra o que o servidor devolveu: um campo em falta não aparece (nada é inventado).
const ESTADO = { NEW: 'Novo', USED: 'Usado', REFURBISHED: 'Recondicionado' };
const Linhas = ({ l }) => <dl className="u-margin_0">{l.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => <div key={k} className="u-display_flex u-justify-content_space-between u-gap_16px u-padding_11px_0 u-border-bottom_1px_solid_var_--surf2"><dt className="u-caption">{k}</dt><dd className="u-margin_0 u-text-align_right u-overflow-wrap_anywhere">{v}</dd></div>)}</dl>;

function Ficha({ p: { p } }) {
  return <><Linhas l={[
    ['Categoria', p.category?.name || p.category], ['Estado', ESTADO[String(p.condition).toUpperCase()] || p.condition], ['Marca', p.brand], ['Modelo', p.model], ['Código (SKU)', p.sku], ['Peso', p.weightGrams && `${p.weightGrams} g`], ['Dimensões', p.dimensions], ['Cor', p.color], ['Tamanho', p.size],
    ['Local', p.location], ['Entrega', p.deliveryMethod], ['Prazo', p.deliveryTime], ['Garantia', p.warranty], ['Devoluções', p.returnPolicy],
    ['Publicado', p.createdAt && new Date(p.createdAt).toLocaleDateString('pt-MZ', { dateStyle: 'medium' })],
  ]} />
    {p.priceHistory?.length > 0 && <><h3 className="u-caption u-margin-top_16px">Histórico de preço</h3><Linhas l={p.priceHistory.map((h) => [new Date(h.createdAt).toLocaleDateString('pt-MZ'), `${h.oldPrice} → ${h.newPrice} MT`])} /></>}
  </>;
}

function Desempenho({ p: { p } }) {
  const stock = Number(p.stock);
  return (<>
    <Linhas l={[['Visualizações', p.views], ['Vendas', p.sales], ['Gostos', p.likeCount], ['Comentários', p.commentCount], ['Avaliações', p.ratingCount], ['Stock', p.stock], ['Conversão (vendas/visitas)', Number(p.views) > 0 ? `${(Number(p.sales || 0) / p.views * 100).toFixed(1)}%` : null]]} />
    {stock <= 3 && <p className="u-caption" role="status">{stock > 0 ? 'Stock baixo: reponha antes que esgote.' : 'Esgotado: os compradores não o podem pedir.'}</p>}
  </>);
}

const ECRAS = {
  pedir: { titulo: 'Pedir serviço', C: NovoPedido },
  ficha: { titulo: 'Ficha do produto', C: Ficha },
  desempenho: { titulo: 'Desempenho', C: Desempenho },
  menu: { titulo: 'Opções do produto', C: Menu },
  perguntar: { titulo: 'Perguntar ao vendedor', C: Perguntar },
  loja: { titulo: 'Sobre esta loja', C: Loja },
  nota: { titulo: 'A minha nota', C: Nota },
};

export default function FolhasProduto() {
  const rota = usePathname(), [abrir, folhas] = useCadeia(ECRAS, { chave: `produto:${rota}` });
  const slug = /^\/produto\/([^/]+)$/.exec(rota)?.[1];
  useEffect(() => {
    const f = (e) => { const s = /\/produto\/([^/?#]+)/.exec(e.detail || '')?.[1]; if (s) abrir('menu', { slug: decodeURIComponent(s) }); };
    window.addEventListener('sokofy:produto', f);
    return () => window.removeEventListener('sokofy:produto', f);
  });
  return (<>
    {slug && !folhas.length && <button type="button" className="btn btn-primary fl-accao" onClick={() => abrirOpcoesProduto(rota)}>Opções</button>}
    {folhas}
  </>);
}
