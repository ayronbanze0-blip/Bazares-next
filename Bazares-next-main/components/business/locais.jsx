'use client';
// Ferramentas sem backend novo: usam o que o aparelho guarda e os dados que a app já recebe.
import { useEffect, useState } from 'react';
import { mt, plural } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { Grupo, Item, Numeros, Nada, Botoes, Texto, Dados } from './Folhas';

const ENC = '/orders/received?limit=200', PROD = '/products/mine?limit=100';
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
function useGuardado(nome, inicial) {
  const { user } = useSession(), k = `sokofy:${nome}:${user?.id || ''}`;
  const [v, setV] = useState(() => ler(k, inicial));
  // Folhas abertas por baixo relêem quando outra folha grava.
  useEffect(() => { const reler = () => setV(ler(k, inicial)); window.addEventListener('sokofy:guardado', reler); return () => window.removeEventListener('sokofy:guardado', reler); }, [k]);
  return [v, (x) => { setV(x); try { localStorage.setItem(k, JSON.stringify(x)); window.dispatchEvent(new Event('sokofy:guardado')); } catch { avisar('Não foi possível guardar neste aparelho.', 'err'); } }];
}
const Campo = ({ r, v, m, ...p }) => <label className="fl-campo">{r}<input value={v} onChange={(e) => m(e.target.value)} {...p} /></label>;
const Botao = ({ children, principal, ...p }) => <button type="button" className={`btn ${principal ? 'btn-primary' : 'btn-ghost'}`} {...p}>{children}</button>;

/* ── Orçamentos ── */
const VAZIO = { cliente: '', linhas: [{ d: '', q: '1', p: '' }], desconto: '', dias: '7' };
const totais = (o) => { const sub = o.linhas.reduce((s, l) => s + Number(l.q || 0) * Number(l.p || 0), 0); const desc = sub * Math.min(100, Math.max(0, Number(o.desconto || 0))) / 100; return { sub, desc, total: sub - desc }; };
const validade = (o) => new Date((o.criado || Date.now()) + Number(o.dias || 0) * 864e5).toLocaleDateString('pt-MZ');
const texto = (o) => [`Orçamento para ${o.cliente}`, ...o.linhas.filter((l) => l.d).map((l) => `${l.q} × ${l.d}: ${mt(Number(l.q) * Number(l.p))}`), Number(o.desconto) ? `Desconto: ${o.desconto}%` : '', `Total: ${mt(totais(o).total)}`, `Válido até ${validade(o)}`].filter(Boolean).join('\n');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function pdf(o) {
  const w = window.open('', '_blank');
  if (!w) return avisar('O navegador bloqueou a janela. Use o WhatsApp.', 'warn');
  w.document.write(`<meta charset="utf-8"><title>Orçamento</title><body style="font:15px sans-serif;padding:24px;white-space:pre-wrap">${esc(texto(o))}`);
  w.document.close(); w.focus(); w.print();
}
function Orcamentos({ abrir }) {
  const [l] = useGuardado('orcamentos', []);
  return <><Botoes><Botao principal onClick={() => abrir('orcamento', {})}>Novo orçamento</Botao></Botoes>
    {l.length ? <Grupo t="Guardados">{l.map((o) => <Item key={o.id} ico="clipboard" t={o.cliente} d={`Válido até ${validade(o)}`} v={mt(totais(o).total)} onClick={() => abrir('orcamento', { id: o.id })} />)}</Grupo> : <Nada>Ainda não há orçamentos.</Nada>}
    <Texto>Os orçamentos ficam só neste telemóvel.</Texto></>;
}
function Orcamento({ p }) {
  const [lista, gravarLista] = useGuardado('orcamentos', []);
  const [o, setO] = useState(() => lista.find((x) => x.id === p.id) || { ...VAZIO, id: Date.now(), criado: Date.now() });
  const linha = (i, k, v) => setO({ ...o, linhas: o.linhas.map((x, n) => (n === i ? { ...x, [k]: v } : x)) });
  const pronto = () => { if (o.cliente.trim() && totais(o).total > 0) return true; avisar('Indique o cliente e pelo menos um artigo com preço.', 'warn'); return false; };
  const guardar = () => { if (!pronto()) return; gravarLista([o, ...lista.filter((x) => x.id !== o.id)]); avisar('Orçamento guardado.', 'ok'); };
  const gravado = JSON.stringify(lista.find((x) => x.id === o.id)) === JSON.stringify(o);
  return <div data-sem-aviso={gravado ? '' : undefined}>
    <Campo r="Cliente" v={o.cliente} m={(v) => setO({ ...o, cliente: v })} />
    {o.linhas.map((l, i) => <section className="fl-grupo" key={i}><h4>Artigo {i + 1}</h4><Campo r="Descrição" v={l.d} m={(v) => linha(i, 'd', v)} /><Campo r="Quantidade" type="number" v={l.q} m={(v) => linha(i, 'q', v)} /><Campo r="Preço unitário (MT)" type="number" v={l.p} m={(v) => linha(i, 'p', v)} /></section>)}
    <Botoes><Botao onClick={() => setO({ ...o, linhas: [...o.linhas, { d: '', q: '1', p: '' }] })}>Juntar artigo</Botao></Botoes>
    <Campo r="Desconto (%)" type="number" v={o.desconto} m={(v) => setO({ ...o, desconto: v })} />
    <Campo r="Válido por (dias)" type="number" v={o.dias} m={(v) => setO({ ...o, dias: v })} />
    <Numeros n={[[mt(totais(o).sub), 'Subtotal'], [mt(totais(o).total), 'Total']]} />
    <Botoes><Botao principal onClick={guardar}>Guardar</Botao><Botao onClick={() => pronto() && window.open(`https://wa.me/?text=${encodeURIComponent(texto(o))}`, '_blank', 'noopener')}>WhatsApp</Botao><Botao onClick={() => pronto() && pdf(o)}>PDF</Botao></Botoes>
  </div>;
}

/* ── Segmentos de clientes ── */
function Segmentos({ abrir }) {
  return <Dados de={ENC}>{(d) => {
    const m = new Map();
    (d.orders || []).filter((o) => o.status !== 'CANCELADA').forEach((o) => {
      const k = o.buyerId || o.buyer?.id || o.userId || o.buyer?.name || o.user?.name || o.buyerName || 'Cliente';
      const c = m.get(k) || { k, nome: o.buyer?.name || o.user?.name || o.buyerName || 'Cliente', n: 0, total: 0, ultima: 0 };
      c.n += 1; c.total += Number(o.total || 0); c.ultima = Math.max(c.ultima, new Date(o.createdAt).getTime()); m.set(k, c);
    });
    const l = [...m.values()], media = l.reduce((s, c) => s + c.total, 0) / (l.length || 1);
    const grupos = [['Elevado valor', l.filter((c) => c.total >= media * 2)], ['Recorrentes', l.filter((c) => c.n > 1)], ['Novos', l.filter((c) => c.n === 1 && Date.now() - c.ultima < 30 * 864e5)], ['Inactivos há 60 dias', l.filter((c) => Date.now() - c.ultima > 60 * 864e5)]];
    return l.length ? grupos.map(([t, g]) => <Grupo key={t} t={`${t} (${g.length})`}>{g.length ? g.map((c) => <Item key={c.k} ico="users" t={c.nome} d={plural(c.n, 'encomenda')} v={mt(c.total)} onClick={() => abrir('cliente', { k: c.k })} />) : <Item t="Ninguém neste grupo" />}</Grupo>) : <Nada>Ainda não há clientes.</Nada>;
  }}</Dados>;
}

/* ── Fornecedores ── */
const FORN = { nome: '', contacto: '', fornece: '' };
function Fornecedores() {
  const [l, gravar] = useGuardado('fornecedores', []);
  const [f, setF] = useState(FORN);
  const juntar = () => { if (!f.nome.trim()) return avisar('Escreva o nome do fornecedor.', 'warn'); gravar([{ ...f, id: Date.now() }, ...l]); setF(FORN); };
  return <>
    <Campo r="Nome" v={f.nome} m={(v) => setF({ ...f, nome: v })} /><Campo r="Contacto" type="tel" v={f.contacto} m={(v) => setF({ ...f, contacto: v })} /><Campo r="O que fornece" v={f.fornece} m={(v) => setF({ ...f, fornece: v })} />
    <Botoes><Botao principal onClick={juntar}>Juntar fornecedor</Botao></Botoes>
    {l.map((x) => <Grupo key={x.id} t={x.nome}><Item ico="box" t={x.fornece || 'Sem descrição'} d={x.contacto} />{x.contacto && <a className="fl-item" href={`tel:${x.contacto}`}>Ligar</a>}<button type="button" className="fl-item" onClick={async () => { if (await perguntar(`Apagar ${x.nome}?`, { perigo: true })) gravar(l.filter((y) => y.id !== x.id)); }}>Apagar</button></Grupo>)}
  </>;
}

/* ── Alertas de stock (usa o mínimo apontado em cada produto) ── */
function Alertas({ abrir }) {
  const { user } = useSession();
  return <Dados de={PROD}>{(d, carregar) => {
    const l = (d.products || []).map((p) => ({ ...p, min: Number(ler(`sokofy:campos:${user?.id || ''}:produto:${p.id}`, {}).minimo || 5) })).filter((p) => Number(p.stock || 0) <= p.min);
    return <>{l.length ? <Repor l={l} abrir={abrir} carregar={carregar} /> : <Nada>Nenhum produto abaixo do mínimo.</Nada>}<Texto>Sem mínimo apontado no produto, conta 5 unidades.</Texto></>;
  }}</Dados>;
}
function Repor({ l, abrir, carregar }) {
  const [novo, setNovo] = useState({}), [ocupado, setOcupado] = useState(false);
  const validos = Object.entries(novo).filter(([, q]) => q.trim() !== '' && Number.isInteger(Number(q)) && Number(q) >= 0);
  const gravar = async () => {
    setOcupado(true);
    const res = await Promise.allSettled(validos.map(([id, q]) => request('PATCH', `/products/${encodeURIComponent(id)}/stock`, { body: { stock: Number(q) } })));
    const falhas = validos.filter((_, i) => res[i].status === 'rejected');
    setNovo(Object.fromEntries(falhas));
    avisar(falhas.length ? `${plural(falhas.length, 'produto')} por actualizar. Tente de novo.` : 'Stock actualizado.', falhas.length ? 'err' : 'ok');
    await carregar(); setOcupado(false);
  };
  return <div data-sem-aviso={validos.length ? undefined : ''}>
    {l.map((p) => <section className="fl-grupo" key={p.id}>
      <div className="fl-lista"><Item ico="alertTriangle" t={p.name} d={`Mínimo: ${p.min}`} v={p.stock || 0} onClick={() => abrir('produto', { id: p.id, nome: p.name })} /></div>
      <label className="fl-campo">Novo stock<input inputMode="numeric" value={novo[p.id] ?? ''} onChange={(e) => setNovo({ ...novo, [p.id]: e.target.value })} /></label>
    </section>)}
    <Botoes><Botao principal disabled={!validos.length || ocupado} onClick={gravar}>{ocupado ? 'A guardar…' : `Actualizar ${plural(validos.length, 'produto')}`}</Botao></Botoes>
  </div>;
}

/* ── Exportar ── */
function csv(nome, linhas) {
  const cel = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.map((l) => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv' }));
  a.download = `${nome}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const Exportar = () => <Dados de={ENC}>{(d) => <Dados de={PROD}>{(q) => <>
  <Grupo t="Ficheiros para Excel">
    <Item ico="download" t="Encomendas" d={plural((d.orders || []).length, 'encomenda')} onClick={() => csv('encomendas', [['Referência', 'Data', 'Cliente', 'Estado', 'Total'], ...(d.orders || []).map((o) => [o.id, new Date(o.createdAt).toLocaleDateString('pt-MZ'), o.buyer?.name || o.user?.name || o.buyerName, o.status, o.total])])} />
    <Item ico="download" t="Produtos e stock" d={plural((q.products || []).length, 'produto')} onClick={() => csv('produtos', [['Nome', 'Preço', 'Stock', 'Categoria'], ...(q.products || []).map((p) => [p.name, p.price, p.stock, p.category])])} />
  </Grupo><Texto>Cada ficheiro leva no máximo 200 encomendas ou 100 produtos, os que a app carrega.</Texto></>}</Dados>}</Dados>;

/* ── Ponto de venda e caixa ── */
const hoje = (t) => new Date(t).toDateString() === new Date().toDateString();
const soma = (l) => l.reduce((s, x) => s + Number(x.valor || 0), 0);
const partilhar = (t) => window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
const apagar = (q) => perguntar(`Apagar ${q}?`, { perigo: true });
function Venda({ abrir }) {
  const [caixa, gravar] = useGuardado('caixa', []);
  const [cesto, setCesto] = useState({}), [recebido, setRecebido] = useState(''), [meio, setMeio] = useState('Dinheiro');
  return <Dados de={PROD}>{(d) => {
    const l = d.products || [], itens = l.filter((p) => cesto[p.id]), total = itens.reduce((s, p) => s + Number(p.price) * cesto[p.id], 0);
    const mais = (id, n) => setCesto({ ...cesto, [id]: Math.max(0, (cesto[id] || 0) + n) });
    const fechar = () => {
      if (!total) return avisar('Junte pelo menos um produto.', 'warn');
      if (recebido && Number(recebido) < total) return avisar('O valor recebido não chega.', 'warn');
      gravar([{ id: Date.now(), valor: total, d: itens.map((p) => `${cesto[p.id]} × ${p.name}`).join(', '), meio }, ...caixa]);
      setCesto({}); setRecebido(''); avisar('Venda registada na caixa.', 'ok');
    };
    return <>
      <Numeros n={[[mt(total), 'Total da venda'], [recebido ? mt(Math.max(0, Number(recebido) - total)) : '—', 'Troco']]} />
      <Grupo t="Tocar para juntar">{l.map((p) => <Item key={p.id} ico="plus" t={p.name} d={mt(p.price)} v={cesto[p.id] || undefined} onClick={() => mais(p.id, 1)} />)}</Grupo>
      {itens.length > 0 && <Grupo t="Tocar para retirar">{itens.map((p) => <Item key={p.id} ico="close" t={p.name} v={cesto[p.id]} onClick={() => mais(p.id, -1)} />)}</Grupo>}
      <label className="fl-campo">Pagamento<select value={meio} onChange={(e) => setMeio(e.target.value)}>{['Dinheiro', 'M-Pesa', 'e-Mola', 'mKesh', 'Cartão'].map((x) => <option key={x}>{x}</option>)}</select></label>
      <Campo r="Valor recebido (MT)" type="number" v={recebido} m={setRecebido} />
      <Botoes><Botao principal onClick={fechar}>Registar venda</Botao><Botao onClick={() => abrir('caixa')}>Ver caixa</Botao></Botoes>
      <Texto>Só regista o valor: não cobra ao cliente nem baixa o stock.</Texto>
    </>;
  }}</Dados>;
}
function Caixa() {
  const [l, gravar] = useGuardado('caixa', []), [d, setD] = useState(''), [v, setV] = useState('');
  const dia = l.filter((x) => hoje(x.id)), ent = soma(dia.filter((x) => x.valor > 0)), sai = -soma(dia.filter((x) => x.valor < 0));
  const despesa = () => { if (!d.trim() || !(Number(v) > 0)) return avisar('Indique a despesa e o valor.', 'warn'); gravar([{ id: Date.now(), valor: -Number(v), d, meio: 'Despesa' }, ...l]); setD(''); setV(''); };
  return <>
    <Numeros n={[[mt(ent), 'Entradas hoje'], [mt(sai), 'Despesas hoje'], [mt(ent - sai), 'Saldo do dia']]} />
    <Campo r="Despesa" v={d} m={setD} /><Campo r="Valor (MT)" type="number" v={v} m={setV} />
    <Botoes><Botao principal onClick={despesa}>Registar despesa</Botao><Botao onClick={() => csv('caixa', [['Data', 'Descrição', 'Meio', 'Valor'], ...l.map((x) => [new Date(x.id).toLocaleString('pt-MZ'), x.d, x.meio, x.valor])])}>Exportar</Botao></Botoes>
    {l.length ? <Grupo t="Movimentos (tocar para apagar)">{l.slice(0, 50).map((x) => <Item key={x.id} ico="wallet" t={x.d} d={`${x.meio} · ${new Date(x.id).toLocaleString('pt-MZ')}`} v={mt(x.valor)} onClick={async () => { if (await apagar(x.d)) gravar(l.filter((y) => y.id !== x.id)); }} />)}</Grupo> : <Nada>A caixa está vazia.</Nada>}
  </>;
}

/* ── Listas simples: tarifas, preços por quantidade, pacotes ── */
function Lista({ nome, campos, botao, linha, mensagem }) {
  const vazio = Object.fromEntries(campos.map(([k]) => [k, '']));
  const [l, gravar] = useGuardado(nome, []), [f, setF] = useState(vazio);
  const juntar = () => { if (campos.some(([k]) => !String(f[k]).trim())) return avisar('Preencha todos os campos.', 'warn'); gravar([...l, { ...f, id: Date.now() }]); setF(vazio); };
  return <>
    {campos.map(([k, r, t]) => <Campo key={k} r={r} type={t || 'text'} v={f[k]} m={(v) => setF({ ...f, [k]: v })} />)}
    <Botoes><Botao principal onClick={juntar}>{botao}</Botao>{l.length > 0 && <Botao onClick={() => partilhar([mensagem, ...l.map((x) => linha(x).join(': '))].join('\n'))}>Enviar ao cliente</Botao>}</Botoes>
    {l.length ? <Grupo t="Tocar para apagar">{l.map((x) => <Item key={x.id} ico="box" t={linha(x)[0]} v={linha(x)[1]} onClick={async () => { if (await apagar(linha(x)[0])) gravar(l.filter((y) => y.id !== x.id)); }} />)}</Grupo> : <Nada>Ainda não há nada aqui.</Nada>}
  </>;
}
const Tarifas = () => <Lista nome="tarifas" botao="Juntar zona" mensagem="Preços de entrega:" campos={[['zona', 'Zona ou bairro'], ['preco', 'Preço (MT)', 'number'], ['prazo', 'Prazo (ex.: 1 dia)']]} linha={(x) => [`${x.zona} (${x.prazo})`, mt(Number(x.preco))]} />;
const Atacado = () => <Lista nome="atacado" botao="Juntar preço" mensagem="Preços por quantidade:" campos={[['produto', 'Produto'], ['qtd', 'A partir de (unidades)', 'number'], ['preco', 'Preço por unidade (MT)', 'number']]} linha={(x) => [`${x.produto}, ${x.qtd}+ unidades`, mt(Number(x.preco))]} />;
const Pacotes = () => <Lista nome="pacotes" botao="Juntar pacote" mensagem="Pacotes da loja:" campos={[['nome', 'Nome do pacote'], ['itens', 'O que leva'], ['preco', 'Preço do pacote (MT)', 'number']]} linha={(x) => [`${x.nome} (${x.itens})`, mt(Number(x.preco))]} />;

/* ── Fidelidade: cartão de carimbos ── */
function Fidelidade() {
  const [l, gravar] = useGuardado('fidelidade', []), [f, setF] = useState(''), [meta, setMeta] = useGuardado('fidelidade-meta', 10);
  const juntar = () => { if (!f.trim()) return avisar('Escreva o nome ou o número do cliente.', 'warn'); gravar([{ id: Date.now(), nome: f.trim(), n: 1 }, ...l]); setF(''); };
  const carimbar = async (x) => {
    const cheio = x.n >= meta;
    if (!(await perguntar(cheio ? `Entregar o prémio a ${x.nome} e recomeçar?` : `Juntar um carimbo a ${x.nome}?`, { perigo: false }))) return;
    gravar(l.map((y) => (y.id === x.id ? { ...y, n: cheio ? 0 : y.n + 1 } : y)));
  };
  return <>
    <div data-sem-aviso=""><Campo r="Carimbos para ganhar o prémio" type="number" v={meta} m={(v) => setMeta(Math.max(1, Number(v) || 1))} /></div>
    <Campo r="Novo cliente" v={f} m={setF} /><Botoes><Botao principal onClick={juntar}>Criar cartão</Botao></Botoes>
    {l.length ? <Grupo t="Tocar para carimbar">{l.map((x) => <Item key={x.id} ico={x.n >= meta ? 'trophy' : 'check'} t={x.nome} d={x.n >= meta ? 'Prémio disponível' : `Faltam ${meta - x.n}`} v={`${x.n}/${meta}`} onClick={() => carimbar(x)} />)}</Grupo> : <Nada>Ainda não há cartões.</Nada>}
  </>;
}

/* ── Entregadores, recolha, pré-encomendas ── */
const Entregadores = () => <Lista nome="entregadores" botao="Juntar entregador" mensagem="Entregadores:" campos={[['nome', 'Nome'], ['contacto', 'Contacto', 'tel'], ['zona', 'Zona e horas livres']]} linha={(x) => [`${x.nome} (${x.zona})`, x.contacto]} />;
const Recolha = () => <Lista nome="recolha" botao="Juntar ponto" mensagem="Pontos de recolha:" campos={[['local', 'Local'], ['horario', 'Horário']]} linha={(x) => [x.local, x.horario]} />;
const PreEncomendas = () => <Lista nome="pre-encomendas" botao="Juntar pré-encomenda" mensagem="Pré-encomendas:" campos={[['cliente', 'Cliente'], ['artigo', 'Artigo'], ['sinal', 'Sinal recebido (MT)', 'number'], ['data', 'Chega em', 'date']]} linha={(x) => [`${x.cliente}: ${x.artigo}, chega ${x.data}`, mt(Number(x.sinal))]} />;

/* ── Alugueres, com aviso de datas sobrepostas ── */
const ALUGUER = { artigo: '', cliente: '', inicio: '', fim: '', caucao: '' };
function Alugueres() {
  const [l, gravar] = useGuardado('alugueres', []), [f, setF] = useState(ALUGUER);
  const m = (k) => (v) => setF({ ...f, [k]: v });
  const reservar = () => {
    if (!f.artigo.trim() || !f.cliente.trim() || !f.inicio || !f.fim) return avisar('Preencha o artigo, o cliente e as datas.', 'warn');
    if (f.fim < f.inicio) return avisar('A devolução não pode ser antes da saída.', 'warn');
    const igual = (x) => x.artigo.trim().toLowerCase() === f.artigo.trim().toLowerCase();
    const choque = l.find((x) => igual(x) && x.inicio <= f.fim && f.inicio <= x.fim);
    if (choque) return avisar(`Já reservado para ${choque.cliente}, de ${choque.inicio} a ${choque.fim}.`, 'err');
    gravar([...l, { ...f, id: Date.now() }].sort((a, b) => a.inicio.localeCompare(b.inicio))); setF(ALUGUER);
  };
  return <>
    <Campo r="Artigo" v={f.artigo} m={m('artigo')} /><Campo r="Cliente" v={f.cliente} m={m('cliente')} />
    <Campo r="Sai em" type="date" v={f.inicio} m={m('inicio')} /><Campo r="Devolve em" type="date" v={f.fim} m={m('fim')} /><Campo r="Caução (MT)" type="number" v={f.caucao} m={m('caucao')} />
    <Botoes><Botao principal onClick={reservar}>Reservar</Botao></Botoes>
    {l.length ? <Grupo t="Reservas (tocar quando devolver)">{l.map((x) => <Item key={x.id} ico="calendar" t={`${x.artigo}: ${x.cliente}`} d={`${x.inicio} a ${x.fim}`} v={mt(Number(x.caucao))} onClick={async () => { if (await perguntar(`Marcar ${x.artigo} como devolvido?`, { perigo: false })) gravar(l.filter((y) => y.id !== x.id)); }} />)}</Grupo> : <Nada>Sem reservas.</Nada>}
  </>;
}

/* ── Relatório do mês: encomendas entregues e caixa ── */
function Relatorio() {
  const [caixa] = useGuardado('caixa', []);
  const [mes, setMes] = useState(() => new Date().toLocaleDateString('en-CA').slice(0, 7));
  const doMes = (t) => new Date(t).toLocaleDateString('en-CA').startsWith(mes);
  return <><Campo r="Mês" type="month" v={mes} m={setMes} /><Dados de={ENC}>{(d) => {
    const ent = (d.orders || []).filter((o) => o.status === 'ENTREGUE' && doMes(o.createdAt)), cx = caixa.filter((x) => doMes(x.id));
    const online = ent.reduce((s, o) => s + Number(o.total || 0), 0), loja = soma(cx.filter((x) => x.valor > 0)), desp = -soma(cx.filter((x) => x.valor < 0));
    const linhas = [['Vendas no Sokofy', online], ['Vendas na loja', loja], ['Despesas', desp], ['Saldo', online + loja - desp]];
    return <><Numeros n={linhas.map(([t, v]) => [mt(v), t])} />
      <Botoes><Botao principal onClick={() => partilhar([`Relatório ${mes}`, ...linhas.map(([t, v]) => `${t}: ${mt(v)}`)].join('\n'))}>Partilhar</Botao><Botao onClick={() => csv(`relatorio-${mes}`, [['Rubrica', 'MT'], ...linhas])}>Exportar</Botao></Botoes>
      <Texto>Não desconta comissões. Conta as 200 encomendas mais recentes.</Texto></>;
  }}</Dados></>;
}

/* ── Cópia de segurança do que só existe neste aparelho ── */
const NOMES = ['campos', 'orcamentos', 'fornecedores', 'caixa', 'tarifas', 'atacado', 'pacotes', 'fidelidade', 'fidelidade-meta', 'entregadores', 'recolha', 'pre-encomendas', 'alugueres'];
function Copia() {
  const { user } = useSession(), uid = String(user?.id || '');
  const minhas = () => Object.keys(localStorage).filter((k) => { const [a, n, u] = k.split(':'); return a === 'sokofy' && NOMES.includes(n) && u === uid; });
  const guardar = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(minhas().map((k) => [k, localStorage.getItem(k)])))], { type: 'application/json' }));
    a.download = `sokofy-copia-${new Date().toLocaleDateString('en-CA')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const repor = async (e) => {
    const ficheiro = e.target.files?.[0]; e.target.value = '';
    if (!ficheiro) return;
    try {
      const itens = Object.entries(JSON.parse(await ficheiro.text())).filter(([k, v]) => { const [a, n] = k.split(':'); if (a !== 'sokofy' || !NOMES.includes(n)) return false; JSON.parse(v); return true; });
      if (!itens.length) return avisar('Este ficheiro não é uma cópia do Sokofy.', 'warn');
      if (!(await perguntar('Repor a cópia substitui os dados com o mesmo nome neste telemóvel. Continuar?', { perigo: true }))) return;
      itens.forEach(([k, v]) => { const partes = k.split(':'); partes[2] = uid; localStorage.setItem(partes.join(':'), v); });
      window.dispatchEvent(new Event('sokofy:guardado')); avisar('Cópia reposta.', 'ok');
    } catch { avisar('Não foi possível ler este ficheiro.', 'err'); }
  };
  return <>
    <Texto>Guarde um ficheiro com os apontamentos, a caixa, os orçamentos e as listas. Serve para mudar de telemóvel ou recuperar depois de limpar o navegador.</Texto>
    <Botoes><Botao principal onClick={guardar}>Guardar cópia</Botao></Botoes>
    <label className="fl-campo">Repor uma cópia<input type="file" accept="application/json,.json" onChange={repor} /></label>
  </>;
}

export const LOCAIS_ECRAS = {
  orcamentos: { titulo: 'Orçamentos', C: Orcamentos }, orcamento: { titulo: 'Orçamento', C: Orcamento }, segmentos: { titulo: 'Segmentos de clientes', C: Segmentos },
  fornecedores: { titulo: 'Fornecedores', C: Fornecedores }, venda: { titulo: 'Ponto de venda', C: Venda }, caixa: { titulo: 'Caixa', C: Caixa },
  tarifas: { titulo: 'Tarifas de entrega', C: Tarifas }, atacado: { titulo: 'Preços por quantidade', C: Atacado }, pacotes: { titulo: 'Pacotes', C: Pacotes }, fidelidade: { titulo: 'Cartão de fidelidade', C: Fidelidade },
  relatorio: { titulo: 'Relatório do mês', C: Relatorio }, alugueres: { titulo: 'Alugueres', C: Alugueres }, preencomendas: { titulo: 'Pré-encomendas', C: PreEncomendas },
  entregadores: { titulo: 'Entregadores', C: Entregadores }, recolha: { titulo: 'Pontos de recolha', C: Recolha }, copia: { titulo: 'Cópia de segurança', C: Copia }, alertas: { titulo: 'Alertas de stock', C: Alertas }, exportar: { titulo: 'Exportar dados', C: Exportar },
};
