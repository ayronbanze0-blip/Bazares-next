'use client';
// Funcionalidades em cadeia: procurar por orçamento, perguntar ao vendedor e ver se dá para confiar.
import { perguntasPara } from '@/lib/perguntas';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { adicionarALista } from '@/lib/lista';

const e = encodeURIComponent;
const mt = (v) => `${Number(v).toLocaleString('pt-MZ')} MT`;
const imagem = (p) => (typeof p.images?.[0] === 'string' ? p.images[0] : p.images?.[0]?.url);
const Nota = ({ children }) => <p className="u-caption" role="status">{children}</p>;

function usePedido(caminho, params) {
  const [r, setR] = useState({ d: null, erro: '' });
  const chave = JSON.stringify(params || {});
  useEffect(() => {
    request('GET', caminho, params ? { params } : undefined)
      .then((x) => setR({ d: x?.data || x, erro: '' }))
      .catch((x) => setR({ d: null, erro: x?.message || 'Não foi possível carregar.' }));
  }, [caminho, chave]); // eslint-disable-line react-hooks/exhaustive-deps
  return r;
}

// 1. Orçamento → resultados → produto → perguntar
function Orcamento({ abrir }) {
  const [v, setV] = useState('');
  return (<>
    <Nota>Quanto quer gastar, no máximo?</Nota>
    <Grupo>{[500, 1500, 5000, 15000].map((n) => <Item key={n} ico="search" t={`Até ${mt(n)}`} onClick={() => abrir('resultados', { max: n })} />)}</Grupo>
    <input className="input" inputMode="numeric" value={v} onChange={(x) => setV(x.target.value.replace(/\D/g, ''))} placeholder="Outro valor em MT" aria-label="Outro valor em MT" />
    <button type="button" className="btn btn-primary btn-block" disabled={!Number(v)} onClick={() => abrir('resultados', { max: Number(v) })}>Ver o que cabe</button>
  </>);
}

function Resultados({ p, abrir }) {
  const { d, erro } = usePedido('/products', { q: p.q, maxPrice: p.max, limit: 20 });
  if (!d) return <Nota>{erro || 'A procurar…'}</Nota>;
  const l = Array.isArray(d) ? d : d.products || d.items || [];
  if (!l.length) return <Nota>Nada até {mt(p.max)}. Volte atrás e suba o valor.</Nota>;
  return <Grupo>{l.map((x) => <Item key={x.id} img={imagem(x)} ico="box" t={x.name} v={mt(x.price)} onClick={() => abrir('artigo', { id: x.id })} />)}</Grupo>;
}

function Artigo({ p, abrir }) {
  const { user } = useSession();
  const { d, erro } = usePedido(`/products/${e(p.id)}`);
  if (!d) return <Nota>{erro || 'A carregar…'}</Nota>;
  const x = d.product || d, loja = x.bazar?.id || x.bazarId;
  const guardar = () => { adicionarALista(user?.id, x.name, { price: Number(x.price) || 0 }); abrir('lista'); };
  return (<>
    <p><b>{x.name}</b><br />{mt(x.price)}</p>
    <Grupo>
      <Item ico="send" t="Perguntar ao vendedor" onClick={() => abrir('perguntar', { id: p.id })} />
      {loja && <Item ico="info" t="Posso confiar nesta loja?" onClick={() => abrir('confiar', { id: loja })} />}
      <Item ico="bookmark" t="Guardar na lista de compras" onClick={guardar} />
      <Item ico="eye" t="Ver o artigo completo" href={`/produto/${p.id}`} />
    </Grupo>
  </>);
}

// 2. Pergunta → rever → enviada
function Perguntar({ p, abrir }) {
  const { d, erro } = usePedido(`/products/${e(p.id)}`);
  if (!d) return <Nota>{erro || 'A carregar…'}</Nota>;
  const x = d.product || d, para = x.seller?.id || x.sellerId || x.bazar?.sellerId;
  if (!para) return <Nota>Este artigo não tem vendedor para contactar.</Nota>;
  const escolher = (q) => abrir('rever', { para, texto: `Olá! Sobre "${x.name}": ${q}` });
  return <Grupo>{[...perguntasPara(x.category), ''].map((q) => <Item key={q} ico="send" t={q || 'Escrever outra pergunta'} onClick={() => escolher(q)} />)}</Grupo>;
}

function Rever({ p, abrir }) {
  const { user } = useSession();
  const [t, setT] = useState(p.texto), [estado, setEstado] = useState('');
  const enviar = async () => {
    setEstado('A enviar…');
    try {
      const r = await request('GET', `/chat/with/${e(p.para)}`), c = r?.data?.chat || r?.data;
      await request('POST', `/chat/${e(c.id)}/messages`, { body: { text: t.trim(), clientMessageId: crypto.randomUUID() } });
      setEstado('Enviada'); abrir('enviada', { chat: c.id });
    } catch { setEstado('Não foi enviada. Tente outra vez.'); }
  };
  if (!user) return <Grupo><Item ico="send" t="Entre para enviar a mensagem" href="/entrar" /></Grupo>;
  return (<>
    <textarea className="input u-width_100pc u-min-height_110px" value={t} onChange={(x) => setT(x.target.value)} aria-label="Mensagem" />
    <Nota>{estado}</Nota>
    <button type="button" className="btn btn-primary btn-block" disabled={!t.trim() || estado === 'A enviar…' || estado === 'Enviada'} onClick={enviar}>Enviar mensagem</button>
  </>);
}

function Enviada({ p, abrir }) {
  const router = useRouter();
  return (<>
    <Nota>Mensagem enviada. A resposta aparece nas suas conversas.</Nota>
    <Grupo>
      <Item ico="send" t="Abrir a conversa" onClick={() => router.push(`/conversas/${p.chat}`)} />
      <Item ico="info" t="Comprar sem risco" onClick={() => abrir('seguro')} />
      <Item ico="search" t="Procurar mais por orçamento" onClick={() => abrir('orcamento')} />
    </Grupo>
  </>);
}

// 3. Confiança: factos da loja → avaliações / como se proteger
function Confiar({ p, abrir }) {
  const { d, erro } = usePedido(`/bazars/${e(p.id)}`);
  if (!d) return <Nota>{erro || 'A carregar…'}</Nota>;
  const b = d.bazar || d;
  return (<>
    <p><b>{b.name}</b></p>
    <Grupo>
      <Item ico="info" t={b.verified ? 'Loja verificada' : 'Loja ainda não verificada'} />
      {b.createdAt && <Item ico="clock" t="Na Sokofy desde" v={new Date(b.createdAt).toLocaleDateString('pt-MZ', { month: 'long', year: 'numeric' })} />}
      <Item ico="star" t="O que dizem os compradores" onClick={() => abrir('avaliacoes', { id: p.id })} />
      <Item ico="tools" t="Comprar sem risco" onClick={() => abrir('seguro')} />
    </Grupo>
  </>);
}

function Seguro() {
  return (<Grupo>
    <Item ico="info" t="Não envie dinheiro antecipado fora do app" />
    <Item ico="eye" t="Confirme o artigo antes de dar a compra por concluída" />
    <Item ico="support" t="Algo estranho? Fale com o suporte" href="/suporte" />
    <Item ico="clock" t="Ver as regras de reembolso" href="/reembolsos" />
  </Grupo>);
}

export const FUNCOES = {
  orcamento: { titulo: 'Procurar por orçamento', C: Orcamento },
  resultados: { titulo: (p) => `Até ${mt(p.max)}`, C: Resultados },
  artigo: { titulo: 'Artigo', C: Artigo },
  perguntar: { titulo: 'Perguntar ao vendedor', C: Perguntar },
  rever: { titulo: 'Rever mensagem', C: Rever },
  enviada: { titulo: 'Enviada', C: Enviada },
  confiar: { titulo: 'Posso confiar?', C: Confiar },
  seguro: { titulo: 'Comprar sem risco', C: Seguro },
};
