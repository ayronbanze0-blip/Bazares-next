'use client';
// Cadeias longas: presente, lista de compras, vender um artigo e conferir uma encomenda.
import { useEffect, useState } from 'react';
import { Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { lerLista, guardarLista, totalPorComprar } from '@/lib/lista';

const mt = (v) => `${Math.round(v).toLocaleString('pt-MZ')} MT`;
const Nota = ({ children }) => <p className="u-caption" role="status">{children}</p>;
const Botao = ({ children, ...r }) => <button type="button" className="btn btn-primary btn-block" {...r}>{children}</button>;
const Opcoes = ({ l, ir, ico = 'box' }) => <Grupo>{l.map(([t, v]) => <Item key={t} ico={ico} t={t} onClick={() => ir(v ?? t)} />)}</Grupo>;
const copiar = async (texto, avisar) => {
  try { if (navigator.share) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); avisar('Copiado.'); } }
  catch (x) { if (x?.name !== 'AbortError') avisar('Não foi possível partilhar.'); }
};

// Escolher: entrada das funcionalidades de compra
const Comprar = ({ abrir }) => (<Grupo>
  <Item ico="star" t="Escolher um presente" onClick={() => abrir('presente')} />
  <Item ico="search" t="Procurar por orçamento" onClick={() => abrir('orcamento')} />
  <Item ico="bookmark" t="A minha lista de compras" onClick={() => abrir('lista')} />
  <Item ico="info" t="Comprar sem risco" onClick={() => abrir('seguro')} />
</Grupo>);

// Presente: para quem → gosto → valor → resultados → artigo → …
const Presente = ({ abrir }) => (<><Nota>Para quem é?</Nota><Opcoes ico="star" l={[['Para ela'], ['Para ele'], ['Para uma criança'], ['Para a casa']]} ir={(quem) => abrir('gosto', { quem })} /></>);
const GOSTOS = { 'Para ela': ['vestido', 'bolsa', 'perfume', 'sapato'], 'Para ele': ['camisa', 'relógio', 'sapatilha', 'telefone'], 'Para uma criança': ['brinquedo', 'roupa', 'livro', 'mochila'], 'Para a casa': ['panela', 'cortina', 'candeeiro', 'cadeira'] };
const Gosto = ({ p, abrir }) => <Opcoes l={GOSTOS[p.quem].map((g) => [g[0].toUpperCase() + g.slice(1), g])} ir={(q) => abrir('valor', { q })} />;
const Valor = ({ p, abrir }) => <Opcoes ico="search" l={[500, 1500, 5000, 15000].map((n) => [`Até ${mt(n)}`, n])} ir={(max) => abrir('resultados', { q: p.q, max })} />;

// Lista: artigos → detalhe → dividir o total → enviar
function Lista({ abrir }) {
  const { user } = useSession(), l = lerLista(user?.id);
  if (!l.length) return (<><Nota>A lista está vazia.</Nota><Botao onClick={() => abrir('orcamento')}>Procurar artigos</Botao></>);
  return (<>
    <Grupo>{l.map((i) => <Item key={i.id} ico="box" t={i.name} d={i.done ? 'Comprado' : undefined} v={i.price ? mt(i.price) : ''} onClick={() => abrir('item', { id: i.id })} />)}</Grupo>
    <Botao onClick={() => abrir('plano')}>Planear os {mt(totalPorComprar(l))}</Botao>
  </>);
}
function ItemLista({ p, abrir }) {
  const { user } = useSession(), [l, setL] = useState(() => lerLista(user?.id));
  const i = l.find((x) => x.id === p.id);
  if (!i) return <Nota>Já não está na lista.</Nota>;
  const mudar = (n) => { setL(n); guardarLista(user?.id, n); };
  return (<><p><b>{i.name}</b></p><Grupo>
    <Item ico="edit" t={i.done ? 'Voltar a por comprar' : 'Marcar como comprado'} onClick={() => mudar(l.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)))} />
    <Item ico="trash" t="Retirar da lista" onClick={() => mudar(l.filter((x) => x.id !== i.id))} />
    <Item ico="bars" t="Planear o dinheiro" onClick={() => abrir('plano')} />
  </Grupo></>);
}
function Plano({ abrir }) {
  const { user } = useSession(), total = totalPorComprar(lerLista(user?.id));
  return (<><Nota>Falta comprar {mt(total)}. Em quantas semanas quer juntar?</Nota><Opcoes ico="clock" l={[1, 2, 4, 8].map((n) => [`${n} semana${n > 1 ? 's' : ''}: ${mt(Math.ceil(total / n))} por semana`, n])} ir={(n) => abrir('partilharLista', { n, total })} /></>);
}
function PartilharLista({ p, abrir }) {
  const { user } = useSession(), [aviso, setAviso] = useState('');
  const texto = `A minha lista (${mt(p.total)}):\n${lerLista(user?.id).filter((i) => !i.done).map((i) => `- ${i.name}`).join('\n')}`;
  return (<><p className="u-white-space_pre-wrap">{texto}</p><Nota>{aviso}</Nota><Botao onClick={() => copiar(texto, setAviso)}>Enviar a alguém</Botao>
    <Grupo><Item ico="star" t="Escolher um presente" onClick={() => abrir('presente')} /></Grupo></>);
}

// Vender: nome → preços → estado → entrega → preço → anúncio → divulgar → confiança
const CONDICAO = { novo: 'Novo', 'usado, em bom estado': 'Usado - Bom estado', 'usado, com marcas de uso': 'Usado - Estado razoável' };
function Vender({ abrir }) {
  const [nome, setNome] = useState('');
  return (<><Nota>O que quer vender?</Nota>
    <input className="input u-width_100pc" value={nome} onChange={(x) => setNome(x.target.value)} placeholder="Ex.: sapatilhas 42" aria-label="Nome do artigo" />
    <Botao disabled={!nome.trim()} onClick={() => abrir('precos', { nome: nome.trim() })}>Ver preços parecidos</Botao></>);
}
function Precos({ p, abrir }) {
  const [r, setR] = useState(null);
  useEffect(() => { request('GET', '/products', { params: { q: p.nome, limit: 20 } }).then((x) => { const d = x?.data || x; setR(Array.isArray(d) ? d : d.products || d.items || []); }).catch(() => setR([])); }, [p.nome]);
  if (!r) return <Nota>A comparar…</Nota>;
  const v = r.map((x) => Number(x.price)).filter(Boolean).sort((a, b) => a - b);
  return (<><Nota>{v.length ? `${v.length} resultados: de ${mt(v[0])} a ${mt(v[v.length - 1])}; o do meio é ${mt(v[Math.floor(v.length / 2)])}.` : 'Não encontrei preços para comparar.'}</Nota>
    <Opcoes l={[['Novo', 'novo'], ['Usado, em bom estado', 'usado, em bom estado'], ['Usado, com marcas', 'usado, com marcas de uso']]} ir={(estado) => abrir('entrega', { ...p, estado })} /></>);
}
const Entrega = ({ p, abrir }) => <Opcoes ico="send" l={[['Entrego eu', 'Faço entregas.'], ['O comprador levanta', 'Levantamento em mão.'], ['As duas opções', 'Entrego ou pode levantar.']]} ir={(entrega) => abrir('preco', { ...p, entrega })} />;
function Preco({ p, abrir }) {
  const [v, setV] = useState('');
  return (<><Nota>Qual é o seu preço?</Nota><input className="input u-width_100pc" inputMode="numeric" value={v} onChange={(x) => setV(x.target.value.replace(/\D/g, ''))} aria-label="Preço em MT" />
    <Botao disabled={!Number(v)} onClick={() => abrir('anuncio', { ...p, preco: Number(v) })}>Escrever o anúncio</Botao></>);
}
function Anuncio({ p, abrir }) {
  const [t, setT] = useState(`${p.nome}, ${p.estado}. ${mt(p.preco)}. ${p.entrega}`), [aviso, setAviso] = useState('');
  return (<><textarea className="input u-width_100pc u-min-height_110px" value={t} onChange={(x) => setT(x.target.value)} aria-label="Texto do anúncio" /><Nota>{aviso}</Nota>
    <Botao onClick={async () => { try { await navigator.clipboard.writeText(t); setAviso('Copiado. Cole na descrição do produto.'); } catch { setAviso('Seleccione o texto e copie.'); } }}>Copiar texto</Botao>
    <Grupo><Item ico="share" t="A seguir: divulgar" onClick={() => abrir('divulgar', { t })} /></Grupo></>);
}
function Divulgar({ p, abrir }) {
  const [aviso, setAviso] = useState('');
  return (<><Nota>{aviso}</Nota><Grupo>
    <Item ico="box" t="Publicar o produto" d="Com o formulário já preenchido" href="/novo-produto" onClick={() => { try { sessionStorage.setItem('sk_pre_produto', JSON.stringify({ name: p.nome, price: String(p.preco), description: p.t, condition: CONDICAO[p.estado] })); } catch {} }} />
    <Item ico="share" t="Enviar o anúncio a contactos" onClick={() => copiar(p.t, setAviso)} />
    <Item ico="eye" t="A seguir: ganhar a confiança do comprador" onClick={() => abrir('credito')} />
  </Grupo></>);
}
const Credito = () => (<Grupo>
  <Item ico="camera" t="Use fotos suas, com boa luz" />
  <Item ico="edit" t="Diga os defeitos antes que perguntem" />
  <Item ico="store" t="Completar a minha loja" href="/meu-bazar" />
  <Item ico="info" t="Verificar a minha conta" href="/verificacao" />
</Grupo>);

// Encomenda: chegou? → estado → igual ao anúncio? → o que fazer
const Conferir = ({ p, abrir }) => (<><Nota>A encomenda já chegou?</Nota><Opcoes l={[['Sim, chegou', true], ['Ainda não', false]]} ir={(sim) => abrir(sim ? 'embalagem' : 'ajuda', { ...p, motivo: 'ainda não chegou' })} /></>);
const Embalagem = ({ p, abrir }) => (<><Nota>Como está a embalagem?</Nota><Opcoes l={[['Inteira', true], ['Danificada', false]]} ir={(ok) => abrir(ok ? 'igual' : 'ajuda', { ...p, motivo: 'chegou danificada' })} /></>);
const Igual = ({ p, abrir }) => (<><Nota>O artigo é igual ao anunciado?</Nota><Opcoes l={[['Sim', true], ['Não', false]]} ir={(ok) => abrir(ok ? 'tudoCerto' : 'ajuda', { ...p, motivo: 'não é igual ao anúncio' })} /></>);
const Ajuda = ({ p, abrir }) => (<><Nota>Guarde fotos do que recebeu e das conversas.</Nota><Grupo>
  <Item ico="clock" t="Ver o histórico do pedido" onClick={() => abrir('historico', { id: p.id })} />
  <Item ico="support" t="Falar com o suporte" d={`Diga que ${p.motivo}`} href="/suporte" />
  <Item ico="info" t="Regras de reembolso" href="/reembolsos" />
</Grupo></>);
const TudoCerto = ({ abrir }) => (<><Nota>Ainda bem. Avalie o vendedor na página da encomenda: ajuda o próximo comprador.</Nota><Grupo>
  <Item ico="star" t="Escolher um presente" onClick={() => abrir('presente')} />
  <Item ico="bookmark" t="Ver a minha lista" onClick={() => abrir('lista')} />
</Grupo></>);

const s = (titulo, C) => ({ titulo, C });
export const LONGAS = {
  comprar: s('Ajuda a comprar', Comprar), presente: s('Presente', Presente), gosto: s((p) => p.quem, Gosto), valor: s('Quanto gastar', Valor),
  lista: s('Lista de compras', Lista), item: s('Artigo da lista', ItemLista), plano: s('Planear', Plano), partilharLista: s('Enviar lista', PartilharLista),
  vender: s('Vender um artigo', Vender), precos: s('Preços e estado', Precos), entrega: s('Entrega', Entrega), preco: s('O seu preço', Preco), anuncio: s('O anúncio', Anuncio), divulgar: s('Divulgar', Divulgar), credito: s('Ganhar confiança', Credito),
  conferir: s('Conferir encomenda', Conferir), embalagem: s('Embalagem', Embalagem), igual: s('O artigo', Igual), ajuda: s('O que fazer', Ajuda), tudoCerto: s('Tudo certo', TudoCerto),
};

