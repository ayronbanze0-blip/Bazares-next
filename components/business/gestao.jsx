'use client';
// Gestão do negócio: finanças, encomendas, clientes, catálogo e loja. Só mostra o que o servidor devolve.
import { useHistorico } from '@/lib/historico';
import { eServico } from '@/lib/categorias';
import Cartaz from '@/components/criacao/Cartaz';
import { cartazProduto, cartazLoja } from '@/lib/cartazes';
import { useState } from 'react';
import { baixarCsv } from '@/lib/csv';
import { Secao, Kv } from '@/components/mais/Mais';
import { SECOES } from '@/lib/mais-cfg';
import { useDados } from '@/components/servicos/Base';
import Grafico from '@/components/ecossistema/Grafico';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { cld, mt, plural, timeAgo } from '@/lib/format';
import { ESTADOS } from '@/lib/encomendas';
import { partilharLigacao } from '@/lib/partilhar';
import AccoesEncomenda from '@/components/comercio/AccoesEncomenda';
import { useAccao, usePagamento } from '@/components/servicos/Base';
import { VAZIO } from '@/components/forms/ProdutoForm';
import { Grupo, Item, Numeros, Texto, Nada, Botoes, Chips, Num, Dados } from './Folhas';

const RECEBIDAS = '/orders/received?limit=200';
const PRODUTOS = '/products/mine?limit=100';
export const PLANOS = [[1, 50], [3, 120], [7, 250]];
const PERIODOS = [['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['0', 'Tudo']];
const EM_CURSO = ['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA'];
const dia = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const soma = (l) => l.reduce((s, o) => s + Number(o.total || 0), 0);
const desde = (l, dias) => (Number(dias) ? l.filter((o) => Date.now() - new Date(o.createdAt) < Number(dias) * 864e5) : l);
const ref = (o) => `#${String(o.id).slice(0, 8).toUpperCase()}`;
const quem = (o) => o.buyer?.name || o.user?.name || o.buyerName || 'Cliente';
const quemId = (o) => o.buyerId || o.buyer?.id || o.userId || quem(o);
const nomeItem = (i) => i.name || i.product?.name || 'Produto';
const foto = (p) => { const u = p.images?.[0]?.url || p.image; return u ? cld(u, 90) : undefined; };

const linhaEnc = (abrir) => (o) => <Item key={o.id} ico="box" t={`${ref(o)} · ${quem(o)}`} d={`${ESTADOS[o.status] || o.status} · ${timeAgo(o.createdAt)}`} v={mt(o.total)} onClick={() => abrir('encomenda', { o })} />;

function porProduto(encomendas) {
  const m = new Map();
  encomendas.forEach((o) => (o.items || []).forEach((i) => {
    const k = i.productId || i.product?.id || nomeItem(i), x = m.get(k) || { k, nome: nomeItem(i), qtd: 0, valor: 0, pedidos: [] };
    x.qtd += i.qty || 1; x.valor += (i.qty || 1) * Number(i.price || 0); if (!x.pedidos.includes(o)) x.pedidos.push(o); m.set(k, x);
  }));
  return [...m.values()].sort((a, b) => b.valor - a.valor);
}
function porCliente(encomendas) {
  const m = new Map();
  encomendas.filter((o) => o.status !== 'CANCELADA').forEach((o) => {
    const k = quemId(o), x = m.get(k) || { k, nome: quem(o), pedidos: [] };
    x.pedidos.push(o); m.set(k, x);
  });
  return [...m.values()].sort((a, b) => soma(b.pedidos) - soma(a.pedidos));
}

/* ── Finanças ── */
function Financas({ abrir }) {
  return <Dados de={RECEBIDAS}>{(d) => {
    const l = d.orders || [], ent = l.filter((o) => o.status === 'ENTREGUE'), curso = l.filter((o) => EM_CURSO.includes(o.status));
    return <>
      <Numeros n={[[mt(soma(desde(ent, 30))), 'Vendas entregues (30 dias)'], [mt(soma(curso)), 'Em encomendas por concluir']]} />
      <Semana l={ent} completo={l.length < 200} />
      <Grupo t="Receitas">
        <Item ico="pulse" t="Vendas por período" d="7, 30, 90 dias ou tudo" onClick={() => abrir('vendas')} />
        <Item ico="box" t="Vendas por produto" d="O que mais rende" onClick={() => abrir('por-produto')} />
        <Item ico="users" t="Vendas por cliente" onClick={() => abrir('clientes')} />
      </Grupo>
      <Grupo t="Carteira e gastos">
        <Item ico="wallet" t="Saldo e movimentos" onClick={() => abrir('saldo')} />
        <Item ico="megaphone" t="Investimento em publicidade" d="Anúncios e promoções" onClick={() => abrir('investimentos')} />
        <Item ico="sparkle" t="Calculadora de lucro" d="Preço, custo e promoção" onClick={() => abrir('calc-lucro')} />
      </Grupo>
    </>;
  }}</Dados>;
}
// Últimos 7 dias (vendas entregues, pela data da encomenda) e comparação de 30 dias com os 30 anteriores.
function Semana({ l, completo }) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoje); d.setDate(d.getDate() - (6 - i));
    const total = soma(l.filter((o) => new Date(o.createdAt).toDateString() === d.toDateString()));
    return { nome: d.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '').slice(0, 3), total };
  });
  const max = Math.max(...dias.map((d) => d.total));
  const actual = soma(desde(l, 30)), antes = soma(desde(l, 60)) - actual;
  const dif = completo && antes > 0 ? Math.round(((actual - antes) / antes) * 100) : null;
  return (
    <section className="fl-grupo">
      <h4>Últimos 7 dias</h4>
      {max > 0 ? (
        <Grafico dados={dias.map((d, i) => ({ id: i, nome: d.nome, v: d.total }))} formato={mt} />
      ) : <Nada>Sem vendas entregues nos últimos 7 dias.</Nada>}
      {dif != null && <Texto>{dif >= 0 ? `Mais ${dif}%` : `Menos ${-dif}%`} do que nos 30 dias anteriores.</Texto>}
    </section>
  );
}
// O que pede atenção agora: vendas do dia e encomendas à espera, da mais antiga para a mais nova.
function Hoje({ abrir }) {
  return <Dados de={RECEBIDAS}>{(d) => {
    const l = d.orders || [], hoje = new Date().toDateString();
    const novas = l.filter((o) => new Date(o.createdAt).toDateString() === hoje && o.status !== 'CANCELADA');
    const espera = l.filter((o) => EM_CURSO.includes(o.status)).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return <>
      <Numeros n={[[mt(soma(novas)), 'Pedido hoje'], [espera.length, 'Por concluir']]} />
      {espera.length ? <Grupo t="Tratar primeiro">{espera.map(linhaEnc(abrir))}</Grupo> : <Nada>Está tudo em dia.</Nada>}
    </>;
  }}</Dados>;
}

function Vendas({ abrir }) {
  const [dias, setDias] = useState('30');
  return <><Chips opcoes={PERIODOS} valor={dias} mudar={setDias} /><Dados de={RECEBIDAS}>{(d) => {
    const l = desde((d.orders || []).filter((o) => o.status === 'ENTREGUE'), dias);
    return <>
      <Numeros n={[[mt(soma(l)), 'Total entregue'], [l.length, 'Encomendas'], [mt(l.length ? Math.round(soma(l) / l.length) : 0), 'Valor médio']]} />
      {Number(dias) > 0 && l.length > 0 && <Grafico formato={mt} dados={Array.from({ length: Number(dias) }, (_, i) => {
        const dt = new Date(); dt.setDate(dt.getDate() - (Number(dias) - 1 - i));
        return { id: i, nome: dt.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }), v: soma(l.filter((o) => new Date(o.createdAt).toDateString() === dt.toDateString())) };
      })} />}
      {l.length ? <Grupo>{l.map(linhaEnc(abrir))}</Grupo> : <Nada>Sem vendas entregues neste período.</Nada>}
      {(d.orders || []).length >= 200 && <Texto>Contam as 200 encomendas mais recentes.</Texto>}
    </>;
  }}</Dados></>;
}
function PorProduto({ abrir }) {
  const [por, setPor] = useState('valor');
  return <><Chips opcoes={[['valor', 'Por valor'], ['qtd', 'Por unidades']]} valor={por} mudar={setPor} /><Dados de={RECEBIDAS}>{(d) => {
    const l = porProduto((d.orders || []).filter((o) => o.status === 'ENTREGUE'));
    const total = l.reduce((t, x) => t + Number(x[por] || 0), 0) || 1;
    return l.length ? <Grupo>{[...l].sort((a, b) => b[por] - a[por]).map((x) => <Item key={x.k} ico="box" t={x.nome} d={<>{plural(x.qtd, 'unidade')} ({Math.round((x[por] / total) * 100)}%)<i className="fl-peso"><i style={{ width: `${(x[por] / total) * 100}%` }} /></i></>} v={mt(x.valor)} onClick={() => abrir('produto-vendas', { x })} />)}</Grupo> : <Nada>Ainda não há vendas entregues.</Nada>;
  }}</Dados></>;
}
const ProdutoVendas = ({ p: { x }, abrir }) => <><Numeros n={[[mt(x.valor), 'Total'], [x.qtd, 'Unidades'], [x.pedidos.length, 'Encomendas']]} /><Grupo t="Encomendas">{x.pedidos.map(linhaEnc(abrir))}</Grupo></>;
function Saldo({ abrir }) {
  return <Dados de="/wallet/summary">{(d) => <>
    <Numeros n={[[mt(d.balance || 0), 'Saldo disponível']]} />
    <Botoes><a className="btn btn-primary" href="/carteira">Abrir a carteira</a></Botoes>
    {d.transactions?.length ? <Grupo t="Últimos movimentos">{d.transactions.slice(0, 30).map((t) => <Item key={t.id} ico="wallet" t={t.description || t.type} d={dia(t.createdAt)} v={mt(t.amount ?? t.value ?? 0)} onClick={() => abrir('movimento', { t })} />)}</Grupo> : <Nada>Sem movimentos para mostrar.</Nada>}
  </>}</Dados>;
}
const Movimento = ({ p: { t }, abrir }) => <><Grupo><Item t="Descrição" d={t.description || t.type} /><Item t="Valor" v={mt(t.amount ?? t.value ?? 0)} /><Item t="Data" v={dia(t.createdAt)} />{t.status && <Item t="Estado" v={t.status} />}{t.balanceAfter != null && <Item t="Saldo depois" v={mt(t.balanceAfter)} />}<Item t="Referência" d={String(t.id)} /></Grupo><Grupo><Item ico="download" t="Recibo completo" onClick={() => abrir('recibo', { id: t.id })} /></Grupo></>;
function Investimentos({ abrir }) {
  return <Dados de="/ads">{(a) => <Dados de="/boosts">{(b) => {
    const ads = a.mine || [], bs = b.boosts || (Array.isArray(b) ? b : []);
    const tAds = ads.filter((x) => !['REJEITADA', 'CANCELADA'].includes(x.status)).reduce((s, x) => s + Number(x.paid || 0), 0), tB = bs.reduce((s, x) => s + Number(x.paid || 0), 0);
    return <><Numeros n={[[mt(tAds + tB), 'Total investido']]} /><Grupo>
      <Item ico="megaphone" t="Anúncios" d={plural(ads.length, 'campanha')} v={mt(tAds)} onClick={() => abrir('ads-campanhas')} />
      <Item ico="box" t="Promoções de produtos" d={plural(bs.length, 'promoção', 'promoções')} v={mt(tB)} onClick={() => abrir('promocoes')} />
    </Grupo><Texto>Anúncios rejeitados não contam: o valor volta para a carteira.</Texto></>;
  }}</Dados>}</Dados>;
}

/* ── Encomendas e clientes ── */
function Encomendas({ abrir }) {
  return <Dados de={RECEBIDAS}>{(d) => {
    const l = d.orders || [], n = (s) => l.filter((o) => o.status === s).length;
    return <><Numeros n={[[l.filter((o) => EM_CURSO.includes(o.status)).length, 'Por concluir'], [n('ENTREGUE'), 'Entregues']]} />
      <Grupo t="Por estado">{Object.entries(ESTADOS).map(([k, t]) => <Item key={k} ico="box" t={t} v={n(k)} onClick={() => abrir('encomendas-estado', { k })} />)}</Grupo>
      <Grupo><Item ico="book" t="Como avança uma encomenda" onClick={() => abrir('guia-encomenda')} /></Grupo></>;
  }}</Dados>;
}
const PorEstado = ({ p: { k }, abrir }) => <Dados de={RECEBIDAS}>{(d) => { const l = (d.orders || []).filter((o) => o.status === k); return l.length ? <Grupo>{l.map(linhaEnc(abrir))}</Grupo> : <Nada>Nenhuma encomenda neste estado.</Nada>; }}</Dados>;
function Encomenda({ p, abrir }) {
  const [o, setO] = useState(p.o);
  const reler = async () => { try { const r = await request('GET', RECEBIDAS, { ttl: 0 }); const x = (r?.data?.orders || []).find((y) => y.id === o.id); if (x) setO(x); } catch (e) { avisar(e?.message || 'Não foi possível actualizar.', 'err'); } };
  return <>
    <Numeros n={[[mt(o.total), 'Total'], [ESTADOS[o.status] || o.status, 'Estado']]} />
    <Grupo t="Cliente"><Item ico="users" t={quem(o)} d={o.address || 'Sem morada indicada'} onClick={() => abrir('cliente', { k: quemId(o) })} /></Grupo>
    <Grupo t="Artigos">{(o.items || []).map((i, n) => <Item key={i.id || n} ico="box" t={nomeItem(i)} d={`${i.qty || 1} × ${mt(i.price || 0)}`} v={mt((i.qty || 1) * (i.price || 0))} />)}</Grupo>
    <Botoes><AccoesEncomenda ordem={o} papel="vendedor" onMudou={reler} /><a className="btn btn-ghost" href={`/encomendas/${o.id}`}>Ver página completa</a></Botoes>
  </>;
}
const GuiaEncomenda = () => <><Grupo>{['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA', 'ENTREGUE'].map((k, i) => <Item key={k} ico="check" t={`${i + 1}. ${ESTADOS[k]}`} />)}</Grupo><Texto>O vendedor pode cancelar em qualquer passo antes de "Entregue". Numa compra com prestações já iniciadas, a entrega não é marcada pelo vendedor.</Texto></>;

function Clientes({ abrir }) {
  const [so, setSo] = useState('todos');
  const [q, setQ] = useState('');
  const notas = useDados('/customer-notes'); // sem este endpoint a lista funciona na mesma, só sem notas no CSV
  return <><label className="fl-campo" data-sem-aviso="">Procurar cliente<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome do cliente" /></label><Chips opcoes={[['todos', 'Todos'], ['voltaram', 'Voltaram a comprar'], ['novos', 'Uma compra']]} valor={so} mudar={setSo} /><Dados de={RECEBIDAS}>{(d) => {
    const todos = porCliente(d.orders || []), voltaram = todos.filter((c) => c.pedidos.length > 1).length;
    const l = todos.filter((c) => so === 'todos' || (so === 'voltaram' ? c.pedidos.length > 1 : c.pedidos.length === 1)).filter((c) => String(c.nome || '').toLowerCase().includes(q.trim().toLowerCase()));
    const ultima = (c) => c.pedidos.reduce((m, o) => (String(o.createdAt) > m ? String(o.createdAt) : m), '');
    return <>
      <Numeros n={[[todos.length, 'Clientes'], [voltaram, 'Voltaram'], [todos.length ? `${Math.round((voltaram / todos.length) * 100)}%` : '—', 'Retenção']]} />
      {l.length > 0 && <Botoes><button type="button" className="btn btn-ghost" onClick={() => baixarCsv('clientes.csv', [['Cliente', 'Encomendas', 'Total (MT)', 'Última', 'Nota'], ...l.map((c) => [c.nome, c.pedidos.length, soma(c.pedidos), ultima(c).slice(0, 10), notas.d?.items?.find((n) => n.buyerId === c.k)?.note || ''])])}>Exportar CSV</button></Botoes>}
      {l.length ? <Grupo>{l.map((c) => <Item key={c.k} ico="users" t={c.nome} d={`${plural(c.pedidos.length, 'encomenda')}, última em ${dia(ultima(c))}`} v={mt(soma(c.pedidos))} onClick={() => abrir('cliente', { k: c.k })} />)}</Grupo> : <Nada>Sem clientes para mostrar.</Nada>}
    </>;
  }}</Dados></>;
}
// Nota privada guardada no servidor (segue a conta). Se o servidor não a suportar, não se mostra o campo.
function NotaCliente({ id }) {
  const { d } = useDados('/customer-notes');
  return d ? <NotaCampo id={id} inicial={d.items?.find((n) => n.buyerId === id)?.note || ''} /> : null;
}
function NotaCampo({ id, inicial }) {
  const [v, setV] = useState(inicial), [gravado, setGravado] = useState(inicial), [ocupado, setOcupado] = useState(false);
  const guardar = async () => {
    setOcupado(true);
    try { await request('PUT', `/customer-notes/${encodeURIComponent(id)}`, { body: { note: v } }); setGravado(v); avisar('Nota guardada.', 'ok'); }
    catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    setOcupado(false);
  };
  return <section className="fl-grupo" data-sem-aviso={v !== gravado ? undefined : ''}>
    <label className="fl-campo">Nota privada (segue a sua conta)<textarea rows={2} maxLength={300} value={v} onChange={(e) => setV(e.target.value)} /></label>
    <Botoes><button type="button" className="btn btn-ghost" disabled={v === gravado || ocupado} onClick={guardar}>{ocupado ? 'A guardar…' : 'Guardar nota'}</button></Botoes>
  </section>;
}
const Cliente = ({ p: { k }, abrir }) => <Dados de={RECEBIDAS}>{(d) => {
  const c = porCliente(d.orders || []).find((x) => x.k === k);
  if (!c) return <Nada>Este cliente só tem encomendas canceladas.</Nada>;
  const temId = c.pedidos.some((o) => (o.buyerId || o.buyer?.id || o.userId) === c.k);
  return <><Numeros n={[[mt(soma(c.pedidos)), 'Total encomendado'], [c.pedidos.length, 'Encomendas']]} />
    {temId && <><Botoes><a className="btn btn-primary" href={`/conversas/com/${c.k}`}>Enviar mensagem</a></Botoes><NotaCliente id={c.k} /></>}
    <Grupo t="Produtos que pediu">{porProduto(c.pedidos).map((x) => <Item key={x.k} ico="box" t={x.nome} v={`×${x.qtd}`} />)}</Grupo>
    <Grupo t="Encomendas">{c.pedidos.map(linhaEnc(abrir))}</Grupo></>;
}}</Dados>;

/* ── Catálogo ── */
const FILTROS = { todos: ['Todos os produtos', () => true], esgotados: ['Esgotados', (p) => !(p.stock > 0)], poucos: ['Stock baixo (1 a 5)', (p) => p.stock > 0 && p.stock <= 5], ocultos: ['Ocultos', (p) => p.active === false], vistos: ['Mais vistos', () => true], semVendas: ['Com visitas e sem vendas', (p) => p.views > 0 && !p.sales], semFoto: ['Sem fotografia', (p) => !foto(p)], curtos: ['Descrição curta', (p) => (p.description || '').trim().length < 60] };
// Texto pronto para colar no WhatsApp: só produtos visíveis e com stock (serviços não têm stock a contar).
const ligacao = (x) => `${location.origin}/produto/${x.slug || x.id}`;
const textoVenda = (x) => `${x.name}\n${mt(x.price)}\n${ligacao(x)}`;
const textoCatalogo = (l) => l.filter((p) => p.active !== false && (p.stock > 0 || eServico(p.category))).slice(0, 30).map((p) => `• ${p.name}: ${mt(p.price)}\n${ligacao(p)}`).join('\n\n');
const copiar = async (t) => { try { await navigator.clipboard.writeText(t); avisar('Copiado.'); } catch { avisar('Não foi possível copiar.'); } };
const linhaProd = (abrir) => (x) => <Item key={x.id} img={foto(x)} ico="box" t={x.name} d={`${x.stock > 0 ? `${x.stock} em stock` : 'Esgotado'} · ${plural(x.views || 0, 'visualização', 'visualizações')}`} v={mt(x.price)} onClick={() => abrir('produto', { id: x.id, nome: x.name })} />;
function Catalogo({ abrir }) {
  return <Dados de={PRODUTOS}>{(d) => {
    const l = d.products || [], cats = [...new Set(l.map((p) => p.category).filter(Boolean))];
    return <><Numeros n={[[l.length, 'Produtos'], [l.filter(FILTROS.esgotados[1]).length, 'Esgotados'], [mt(l.filter((p) => !eServico(p.category)).reduce((a, p) => a + (Number(p.price) || 0) * (Number(p.stock) || 0), 0)), 'Valor em stock']]} />
      <Botoes><a className="btn btn-primary" href="/novo-produto">Publicar produto</a><a className="btn btn-ghost" href="/meus-produtos">Editar em lote</a></Botoes>
      {l.length > 0 && <Grupo t="Ferramentas">
        <Item ico="megaphone" t="Copiar catálogo para o WhatsApp" d="Nomes, preços e ligações (até 30)" onClick={() => copiar(textoCatalogo(l))} />
        <Item ico="box" t="Exportar catálogo (CSV)" d="Abre no Excel" onClick={() => baixarCsv('catalogo.csv', [['Nome', 'Categoria', 'Preço (MT)', 'Stock', 'Visualizações', 'Vendas'], ...l.map((p) => [p.name, p.category, p.price, p.stock, p.views || 0, p.sales || 0])])} />
      </Grupo>}
      <Grupo t="Listas">{Object.entries(FILTROS).map(([f, [t, fn]]) => <Item key={f} ico="box" t={t} v={l.filter(fn).length} onClick={() => abrir('produtos', { f })} />)}</Grupo>
      {cats.length > 0 && <Grupo t="Categorias">{cats.map((c) => <Item key={c} ico="grid" t={c} v={l.filter((p) => p.category === c).length} onClick={() => abrir('produtos', { f: 'todos', c })} />)}</Grupo>}</>;
  }}</Dados>;
}
function Produtos({ p: { f, c }, abrir }) {
  const [q, setQ] = useState('');
  return <Dados de={PRODUTOS}>{(d) => {
    const todos = (d.products || []).filter(FILTROS[f][1]).filter((p) => !c || p.category === c);
    if (f === 'vistos') todos.sort((a, b) => (b.views || 0) - (a.views || 0));
    const l = todos.filter((p) => String(p.name).toLowerCase().includes(q.trim().toLowerCase()));
    return <>
      {todos.length > 5 && <label className="fl-campo" data-sem-aviso="">Procurar<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>}
      {l.length ? <Grupo>{l.map(linhaProd(abrir))}</Grupo> : <Nada>Nenhum produto nesta lista.</Nada>}
    </>;
  }}</Dados>;
}
function Produto({ p: { id }, abrir }) {
  return <Dados de={PRODUTOS}>{(d, carregar) => {
    const x = (d.products || []).find((y) => y.id === id);
    return x ? <ProdutoCorpo x={x} carregar={carregar} abrir={abrir} /> : <Nada>Produto não encontrado.</Nada>;
  }}</Dados>;
}
function ProdutoCorpo({ x, carregar, abrir }) {
  const [cartaz, setCartaz] = useState(false);
  const { ocupado, msg, correr } = useAccao(carregar);
  const rota = `/products/${encodeURIComponent(x.id)}`;
  return <>
    <Numeros n={[[mt(x.price), 'Preço'], [x.stock ?? '—', 'Stock'], [x.views || 0, 'Visualizações']]} />
    {msg && <Texto>{msg.texto}</Texto>}
    <Grupo t="Gerir">
      <Item ico="box" t="Acertar o stock" onClick={() => abrir('stock', { id: x.id, v: x.stock || 0 })} />
      <Item ico="image" t="Criar cartaz para partilhar" d="Foto, preço e QR" onClick={() => setCartaz(true)} />
      <Item ico="megaphone" t="Partilhar" onClick={() => partilharLigacao(x.name, `/produto/${x.slug || x.id}`)} />
      <Item ico="box" t="Copiar texto de venda" d="Nome, preço e ligação" onClick={() => copiar(textoVenda(x))} />
      <Item ico="megaphone" t="Publicar no feed" onClick={() => { window.location.href = `/anuncios/novo?produto=${encodeURIComponent(x.id)}`; }} />
      <Item ico="megaphone" t="Promover este produto" onClick={() => abrir('promover', { id: x.id, nome: x.name })} />
      <Item ico="sparkle" t="Calcular o lucro" onClick={() => abrir('calc-lucro', { preco: x.price })} />
      <Item ico="pulse" t="Estatísticas deste produto" onClick={() => abrir('produto-stats', { id: x.id, nome: x.name })} />
    </Grupo>
    {cartaz && <Cartaz dados={cartazProduto(x, eServico(x.category))} fechar={() => setCartaz(false)} />}
    <CamposProduto id={x.id} aoGravar={carregar} />
    <Botoes>
      <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => correr(() => request('PATCH', `${rota}/toggle`, { body: {} }), x.active === false ? 'Produto visível.' : 'Produto oculto.')}>{x.active === false ? 'Mostrar' : 'Ocultar'}</button>
      <a className="btn btn-ghost" href={`/meus-produtos/${x.id}/editar`}>Editar</a>
      <a className="btn btn-ghost" href={`/produto/${x.slug || x.id}`}>Ver como cliente</a>
    </Botoes>
  </>;
}
// Campos do produto: envia o mesmo conjunto que o formulário completo, para nenhum valor se perder.
function CamposProduto({ id, aoGravar }) {
  return <Dados de={`/products/${encodeURIComponent(id)}`}>{(d) => <CamposProdutoForm x={d.product || d} aoGravar={aoGravar} />}</Dados>;
}
function CamposProdutoForm({ x, aoGravar }) {
  const inicial = { name: x.name || '', price: String(x.price ?? ''), description: x.description || '' };
  const [f, setF, barraF, baseF] = useHistorico(inicial); const [gravado, setGravado] = useState(inicial), [ocupado, setOcupado] = useState(false);
  const mudou = Object.keys(f).some((k) => f[k] !== gravado[k]);
  const muda = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const gravar = async () => {
    const preco = Number(f.price);
    if (f.name.trim().length < 3) return avisar('O nome precisa de pelo menos 3 letras.', 'warn');
    if (!(preco > 0)) return avisar('Indique um preço maior que 0.', 'warn');
    if (f.description.trim().length < 10) return avisar('A descrição precisa de pelo menos 10 caracteres.', 'warn');
    setOcupado(true);
    try {
      const todos = { ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, x[k]])), name: f.name.trim(), description: f.description.trim(), price: preco };
      const fd = new FormData();
      Object.entries(todos).forEach(([k, v]) => { if (v !== '' && v != null) fd.append(k, v); });
      await request('PUT', `/products/${encodeURIComponent(x.id)}`, { body: fd });
      setGravado(f); avisar('Produto actualizado.', 'ok'); await aoGravar?.();
    } catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    setOcupado(false);
  };
  return (
    <section className="fl-grupo" data-sem-aviso={mudou ? undefined : ''}>
      <h4>Dados do produto</h4>{barraF}
      <label className="fl-campo">Nome<input value={f.name} onChange={muda('name')} /></label>
      <label className="fl-campo">Preço (MT)<input type="number" inputMode="decimal" value={f.price} onChange={muda('price')} /></label>
      <label className="fl-campo">Descrição<textarea rows={4} value={f.description} onChange={muda('description')} /></label>
      <Botoes><button type="button" className="btn btn-primary" disabled={!mudou || ocupado} onClick={gravar}>{ocupado ? 'A guardar…' : 'Guardar alterações'}</button></Botoes>
    </section>
  );
}
function Stock({ p: { id, v } }) {
  const [n, setN] = useState(v), [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState('');
  const gravar = async () => {
    const q = Number(n); if (!Number.isInteger(q) || q < 0) return setMsg('Escreva um número inteiro, 0 ou mais.');
    setOcupado(true);
    try { await request('PATCH', `/products/${encodeURIComponent(id)}/stock`, { body: { stock: q } }); setMsg('Stock actualizado.'); } catch (e) { setMsg(e?.message || 'Não foi possível actualizar.'); }
    setOcupado(false);
  };
  return <><Num rotulo="Unidades disponíveis" valor={n} mudar={setN} conta={msg === 'Stock actualizado.'} />{msg && <Texto>{msg}</Texto>}<Botoes><button type="button" className="btn btn-primary" disabled={ocupado} onClick={gravar}>Guardar</button></Botoes></>;
}
function Promover({ p: { id, nome }, abrir }) {
  const [pagar, folha] = usePagamento();
  return <>
    <Texto>{nome}</Texto>
    <Grupo t="Duração">{PLANOS.map(([days, preco]) => <Item key={days} ico="box" t={plural(days, 'dia')} d={`${mt(Math.round(preco / days))} por dia`} v={mt(preco)} onClick={() => pagar({
      titulo: 'Promover produto', detalhe: `${plural(days, 'dia')}: ${nome}`, preco, sucesso: 'A promoção está activa.',
      enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: id, days, pedidoId } }),
    })} />)}</Grupo>
    <Grupo><Item ico="sparkle" t="Promoções grátis com o Pro" onClick={() => abrir('pro')} /></Grupo>
    {folha}
  </>;
}
function CalcLucro({ p }) {
  const [preco, setPreco] = useState(p.preco || ''), [custo, setCusto] = useState(''), [qtd, setQtd] = useState(1), [dias, setDias] = useState('0');
  const promo = PLANOS.find(([d]) => String(d) === dias)?.[1] || 0, margem = Number(preco) - Number(custo), lucro = margem * Number(qtd) - promo;
  return <>
    <Num rotulo="Preço de venda (MT)" valor={preco} mudar={setPreco} /><Num rotulo="Custo por unidade (MT)" valor={custo} mudar={setCusto} /><Num rotulo="Unidades vendidas" valor={qtd} mudar={setQtd} />
    <Chips opcoes={[['0', 'Sem promoção'], ...PLANOS.map(([d, v]) => [String(d), `${d} d · ${mt(v)}`])]} valor={dias} mudar={setDias} />
    <Numeros n={[[mt(margem), 'Margem por unidade'], [mt(lucro), 'Lucro estimado'], [margem > 0 && promo ? Math.ceil(promo / margem) : '—', 'Vendas para pagar a promoção']]} />
    <Texto>Estimativa só com os valores que escrever; não inclui entrega nem outros custos.</Texto>
  </>;
}

/* ── Loja ── */
const comBazar = (fn) => <Dados de="/bazars/me">{(d) => { const b = d.bazar || d.bazars?.[0]; return b ? fn(b) : <><Nada>Ainda não tem loja.</Nada><Botoes><a className="btn btn-primary" href="/meu-bazar?criar=1">Criar a minha loja</a></Botoes></>; }}</Dados>;
const Loja = ({ abrir }) => comBazar((b) => <><CartazLoja b={b} />
  <Dados de="/soko-verification/me">{(s) => <Numeros n={[[b.name, 'Loja'], [s.seguidores ?? 0, 'Seguidores']]} />}</Dados>
  <Grupo>
    <Item ico="store" t="Informação da loja" onClick={() => abrir('loja-info')} />
    <Item ico="check" t="Perfil completo?" d="O que ainda falta preencher" onClick={() => abrir('loja-falta')} />
    <Item ico="users" t="Avaliações recebidas" onClick={() => abrir('avaliacoes')} />
    <Item ico="globe" t="Divulgar a loja" onClick={() => abrir('loja-divulgar')} />
  </Grupo>
  <CamposLoja b={b} />
  <Botoes><a className="btn btn-ghost" href="/meu-bazar">Gerir a loja</a><a className="btn btn-ghost" href={`/loja/${b.slug || b.id}`}>Ver como cliente</a></Botoes>
</>);
function CartazLoja({ b }) {
  const [ver, setVer] = useState(false);
  return <><Botoes><button type="button" className="btn btn-primary" onClick={() => setVer(true)}>Criar cartaz da loja com QR</button></Botoes>{ver && <Cartaz dados={cartazLoja(b)} fechar={() => setVer(false)} />}</>;
}
const CAMPOS = [['name', 'Nome'], ['description', 'Descrição'], ['logoUrl', 'Logótipo'], ['coverUrl', 'Capa'], ['location', 'Localização'], ['phone', 'WhatsApp']];
// Campos editáveis da loja: só os que o servidor já aceita em PUT /bazars/me.
function CamposLoja({ b }) {
  const inicial = { name: b.name || '', description: b.description || '', location: b.location || '', phone: String(b.phone || '').replace(/^\+?258\s*/, '') };
  const [f, setF, barraF, baseF] = useHistorico(inicial); const [gravado, setGravado] = useState(inicial), [ocupado, setOcupado] = useState(false);
  const mudou = Object.keys(f).some((k) => f[k] !== gravado[k]);
  const campo = (k, rotulo, extra = {}) => {
    const T = extra.rows ? 'textarea' : 'input';
    return <label className="fl-campo">{rotulo}<T {...extra} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  };
  const gravar = async () => {
    const tel = f.phone.replace(/\s/g, '');
    if (f.name.trim().length < 3) return avisar('O nome precisa de pelo menos 3 letras.', 'warn');
    if (tel && !/^8\d{8}$/.test(tel)) return avisar('Escreva um número com 9 dígitos, começado por 8.', 'warn');
    setOcupado(true);
    try {
      await request('PUT', '/bazars/me', { body: { name: f.name.trim(), category: b.category, description: f.description.trim(), location: f.location.trim(), phone: tel } });
      setGravado(f); avisar('Loja actualizada.', 'ok');
    } catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    setOcupado(false);
  };
  return (
    <section className="fl-grupo">
      <h4>Dados da loja</h4>{barraF}
      {campo('name', 'Nome da loja', { maxLength: 60 })}
      {campo('description', 'Descrição', { rows: 3, maxLength: 300, placeholder: 'O que vende?' })}
      {campo('location', 'Localização', { placeholder: 'Bairro e cidade' })}
      {campo('phone', 'WhatsApp', { type: 'tel', inputMode: 'numeric', placeholder: '84 000 0000' })}
      <Botoes><button type="button" className="btn btn-primary" disabled={!mudou || ocupado} onClick={gravar}>{ocupado ? 'A guardar…' : 'Guardar alterações'}</button></Botoes>
    </section>
  );
}
const LojaInfo = () => comBazar((b) => <CamposLoja b={b} />);
const LojaFalta = () => comBazar((b) => {
  const c = CAMPOS.filter(([k]) => k in b), feitos = c.filter(([k]) => b[k]).length;
  return <><Texto>{feitos} de {c.length} campos preenchidos.</Texto><div className="fl-barra"><i style={{ width: `${c.length ? (feitos / c.length) * 100 : 0}%` }} /></div>
    <Grupo>{c.map(([k, t]) => <Item key={k} ico={b[k] ? 'check' : 'close'} t={t} d={b[k] ? 'Preenchido' : 'Por preencher'} href={b[k] ? undefined : '/meu-bazar'} />)}</Grupo></>;
});
const LojaDivulgar = ({ abrir }) => comBazar((b) => <>
  <Botoes><button type="button" className="btn btn-primary" onClick={() => partilharLigacao(b.name, `/loja/${b.slug || b.id}`)}>Partilhar a ligação</button></Botoes>
  <Grupo t="Mais alcance"><Item ico="megaphone" t="Criar um anúncio" onClick={() => abrir('ads')} /><Item ico="box" t="Promover produtos" onClick={() => abrir('produtos', { f: 'todos' })} /></Grupo>
</>);
const Avaliacoes = () => <Secao sec={SECOES.find((x) => x.id === 'rrev')} semCabecalho />;
const ProdutoStats = ({ p: { id } }) => <Dados de={`/seller/products/${encodeURIComponent(id)}/analytics`}>{(d) => <Kv o={d} />}</Dados>;

export const GESTAO = {
  hoje: { titulo: 'Hoje', C: Hoje },
  financas: { titulo: 'Finanças', C: Financas }, vendas: { titulo: 'Vendas por período', C: Vendas }, 'por-produto': { titulo: 'Vendas por produto', C: PorProduto },
  'produto-vendas': { titulo: (p) => p.x.nome, C: ProdutoVendas }, saldo: { titulo: 'Saldo e movimentos', C: Saldo }, movimento: { titulo: 'Movimento', C: Movimento },
  investimentos: { titulo: 'Investimento', C: Investimentos }, encomendas: { titulo: 'Encomendas recebidas', C: Encomendas }, 'encomendas-estado': { titulo: (p) => ESTADOS[p.k], C: PorEstado },
  encomenda: { titulo: (p) => `Encomenda ${ref(p.o)}`, C: Encomenda }, 'guia-encomenda': { titulo: 'Passos da encomenda', C: GuiaEncomenda },
  clientes: { titulo: 'Clientes', C: Clientes }, cliente: { titulo: 'Cliente', C: Cliente }, catalogo: { titulo: 'Catálogo', C: Catalogo },
  produtos: { titulo: (p) => p.c || FILTROS[p.f][0], C: Produtos }, produto: { titulo: (p) => p.nome, C: Produto }, stock: { titulo: 'Stock', C: Stock },
  promover: { titulo: 'Promover', C: Promover }, 'calc-lucro': { titulo: 'Calculadora de lucro', C: CalcLucro }, loja: { titulo: 'A minha loja', C: Loja },
  'loja-info': { titulo: 'Informação da loja', C: LojaInfo }, 'loja-falta': { titulo: 'Perfil da loja', C: LojaFalta }, 'loja-divulgar': { titulo: 'Divulgar a loja', C: LojaDivulgar },
  avaliacoes: { titulo: 'Avaliações', C: Avaliacoes }, 'produto-stats': { titulo: (p) => `Estatísticas: ${p.nome}`, C: ProdutoStats },
};
