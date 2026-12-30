'use client';
// Vagas, eventos e cursos: o que publicou, o que recebeu e o que comprou.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { MeuBilhete, ConviteEvento } from '@/components/eventos/Bilhete';
import Cartaz from '@/components/criacao/Cartaz';
import { cartazVaga } from '@/lib/cartazes';
import LeitorQr from '@/components/comercio/LeitorQr';
import { request } from '@/lib/api';
import { mt, plural } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { useAccao } from '@/components/servicos/Base';
import { baixarCsv } from '@/lib/csv';
import { Grupo, Item, Numeros, Texto, Nada, Botoes, Chips, Num, Dados } from './Folhas';

const dia = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const CAND = { ENVIADA: 'Enviada', VISTA: 'Vista', PRE_SELECIONADA: 'Pré-seleccionada', ACEITE: 'Aceite', RECUSADA: 'Recusada' };
const activa = (j) => j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date();

/* ── Vagas ── */
function Vagas({ abrir }) {
  return <Dados de="/jobs/mine">{(d) => {
    const j = d.jobs || [], cands = j.flatMap((x) => x.applications || []);
    return <><Numeros n={[[j.filter(activa).length, 'Vagas activas'], [cands.length, 'Candidaturas recebidas']]} />
      <Botoes><a className="btn btn-primary" href="/vagas">Publicar vaga</a></Botoes>
      <Grupo t="Recrutar"><Item ico="briefcase" t="As minhas vagas" v={j.length} onClick={() => abrir('vagas-minhas')} /><Item ico="users" t="Todas as candidaturas" v={cands.length} onClick={() => abrir('candidaturas')} /></Grupo>
      <Grupo t="Procurar"><Item ico="arrowUpRight" t="Candidaturas que enviei" v={d.sent?.length || 0} onClick={() => abrir('enviadas')} /><Item ico="book" t="Como funcionam as vagas" onClick={() => abrir('vagas-guia')} /></Grupo></>;
  }}</Dados>;
}
const VagasMinhas = ({ abrir }) => <Dados de="/jobs/mine">{(d) => (d.jobs?.length ? <Grupo>{d.jobs.map((j) => <Item key={j.id} ico="briefcase" t={j.title} d={`${activa(j) ? 'Activa' : 'Inactiva'} · ${plural(j.applications?.length || 0, 'candidatura')}`} onClick={() => abrir('vaga', { id: j.id, nome: j.title })} />)}</Grupo> : <Nada>Ainda não publicou vagas.</Nada>)}</Dados>;
function Vaga({ p: { id }, abrir }) {
  return <Dados de="/jobs/mine">{(d, carregar) => { const j = (d.jobs || []).find((x) => x.id === id); return j ? <VagaCorpo j={j} carregar={carregar} abrir={abrir} /> : <Nada>Vaga não encontrada.</Nada>; }}</Dados>;
}
function VagaCorpo({ j, carregar, abrir }) {
  const [cartaz, setCartaz] = useState(false);
  const { ocupado, msg, correr } = useAccao(carregar);
  return <>
    <Numeros n={[[activa(j) ? 'Activa' : 'Inactiva', 'Estado'], [j.applications?.length || 0, 'Candidaturas']]} />
    {msg && <Texto>{msg.texto}</Texto>}
    <Grupo><Item t="Empresa" d={j.company} /><Item t="Local" d={j.zone} /><Item t="Contrato" d={j.contract} />{j.salary && <Item t="Salário" d={j.salary} />}<Item t="Visível até" v={dia(j.expiresAt)} /></Grupo>
    {j.description && <Texto>{j.description}</Texto>}
    <Grupo><Item ico="users" t="Candidaturas desta vaga" v={j.applications?.length || 0} onClick={() => abrir('candidaturas', { id: j.id })} /></Grupo>
    {cartaz && <Cartaz dados={cartazVaga(j)} fechar={() => setCartaz(false)} />}
    <Botoes>{activa(j) && <button type="button" className="btn btn-primary" onClick={() => setCartaz(true)}>Criar cartaz da vaga</button>}<a className="btn btn-ghost" href="/vagas">Destacar no topo</a>
      {j.status === 'ACTIVA' && <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={async () => { if (await perguntar(`Retirar a vaga "${j.title}"?`, { perigo: true })) correr(() => request('DELETE', `/jobs/${j.id}`), 'Vaga retirada.'); }}>Retirar vaga</button>}
    </Botoes>
  </>;
}
const todas = (d) => (d.jobs || []).flatMap((j) => (j.applications || []).map((c) => ({ ...c, vaga: j.title, jobId: j.id })));
function Candidaturas({ p, abrir }) {
  const [so, setSo] = useState('');
  return <><Chips opcoes={[['', 'Todas'], ...Object.entries(CAND)]} valor={so} mudar={setSo} /><Dados de="/jobs/mine">{(d) => {
    const base = todas(d).filter((c) => !p.id || c.jobId === p.id), l = base.filter((c) => !so || c.status === so);
    return <>
      <Numeros n={[[base.length, 'Recebidas'], [base.filter((c) => c.status === 'ENVIADA').length, 'Por ver'], [base.filter((c) => c.status === 'PRE_SELECIONADA').length, 'Pré-seleccionadas']]} />
      {l.length > 0 && <Botoes><button type="button" className="btn btn-ghost" onClick={() => baixarCsv('candidaturas.csv', [['Nome', 'Telefone', 'Vaga', 'Estado'], ...l.map((c) => [c.name, c.phone, c.vaga, CAND[c.status] || c.status])])}>Exportar CSV</button></Botoes>}
      {l.length ? <Grupo>{l.map((c) => <Item key={c.id} ico="users" t={c.name} d={p.id ? c.phone : c.vaga} v={CAND[c.status] || c.status} onClick={() => abrir('candidatura', { id: c.id, nome: c.name })} />)}</Grupo> : <Nada>Não há candidaturas aqui.</Nada>}
    </>;
  }}</Dados></>;
}
function Candidatura({ p: { id }, abrir }) {
  return <Dados de="/jobs/mine">{(d, carregar) => { const c = todas(d).find((x) => x.id === id); return c ? <CandidaturaCorpo c={c} carregar={carregar} abrir={abrir} /> : <Nada>Candidatura não encontrada.</Nada>; }}</Dados>;
}
function CandidaturaCorpo({ c, carregar, abrir }) {
  const { ocupado, msg, correr } = useAccao(carregar);
  return <>
    <Grupo><Item t="Vaga" d={c.vaga} onClick={() => abrir('vaga', { id: c.jobId, nome: c.vaga })} /><Item t="Telefone" d={c.phone} /></Grupo>
    {c.message && <Texto>{c.message}</Texto>}
    <Botoes><a className="btn btn-primary" href={`tel:${c.phone}`}>Ligar</a>{c.cvUrl && <a className="btn btn-ghost" href={c.cvUrl} target="_blank" rel="noopener noreferrer">Ver CV</a>}</Botoes>
    {msg && <Texto>{msg.texto}</Texto>}
    <label className="fl-campo">Estado da candidatura<select value={c.status} disabled={ocupado} onChange={(e) => correr(() => request('PATCH', `/jobs/applications/${c.id}`, { body: { status: e.target.value } }), 'Estado actualizado.')}>{Object.entries(CAND).map(([k, t]) => <option key={k} value={k} disabled={k === 'ENVIADA'}>{t}</option>)}</select></label>
  </>;
}
const Enviadas = () => <Dados de="/jobs/mine">{(d) => (d.sent?.length ? <Grupo>{d.sent.map((s) => <Item key={s.id} ico="briefcase" t={s.job?.title || 'Vaga'} d={s.job?.company} v={CAND[s.status] || s.status} />)}</Grupo> : <Nada>Ainda não enviou candidaturas.</Nada>)}</Dados>;
const VagasGuia = () => <Grupo><Item ico="check" t="Procurar e candidatar-se" d="É grátis." /><Item ico="calendar" t="Duração" d="Uma vaga publicada fica visível 30 dias." /><Item ico="users" t="Estados de uma candidatura" d={Object.values(CAND).join(' → ')} /></Grupo>;

/* ── Eventos ── */
const EV = { APROVADO: 'Aprovado', PENDENTE: 'Em análise', CANCELADO: 'Cancelado', LIQUIDADO: 'Pago' };
const Eventos = ({ abrir }) => <Dados de="/events">{(d) => {
  const m = d.mine || [];
  return <><Numeros n={[[m.length, 'Eventos seus'], [m.reduce((s, e) => s + (e.sold || 0), 0), 'Bilhetes vendidos']]} />
    <Botoes><a className="btn btn-primary" href="/eventos">Criar evento</a></Botoes>
    <Grupo><Item ico="calendar" t="Os meus eventos" v={m.length} onClick={() => abrir('eventos-meus')} /><Item ico="wallet" t="Contas dos eventos" d="Bruto, comissão e repasses" onClick={() => abrir('eventos-contas')} /><Item ico="box" t="Os meus bilhetes" v={d.tickets?.length || 0} onClick={() => abrir('bilhetes')} /><Item ico="sparkle" t="Simular a receita" onClick={() => abrir('simular', { fee: d.feePct, titulo: 'Bilhetes' })} /></Grupo></>;
}}</Dados>;
const EventosMeus = ({ abrir }) => <Dados de="/events">{(d) => (d.mine?.length ? <Grupo>{d.mine.map((e) => <Item key={e.id} ico="calendar" t={e.title} d={`${dia(e.startsAt)} · ${e.sold || 0} de ${e.capacity} vendidos`} v={EV[e.status] || e.status} onClick={() => abrir('evento', { e, fee: d.feePct })} />)}</Grupo> : <Nada>Ainda não criou eventos.</Nada>)}</Dados>;
function Entrada({ id }) {
  const { ocupado, msg, correr } = useAccao();
  const [code, setCode] = useState(''), [leitor, setLeitor] = useState(false);
  const entrar = async (c) => { if (c && await correr(() => request('POST', `/events/${encodeURIComponent(id)}/checkin`, { body: { code: c.trim().toLowerCase() } }), (r) => `Entrada válida: ${r?.data?.name || ''}`)) setCode(''); };
  const validar = (ev) => { ev.preventDefault(); entrar(code.trim()); };
  return <form onSubmit={validar} data-sem-aviso=""><label className="fl-campo">Código do bilhete<input value={code} autoCapitalize="characters" onChange={(ev) => setCode(ev.target.value)} /></label>
    {msg && <Texto>{msg.texto}</Texto>}<Botoes><button type="submit" className="btn btn-primary" disabled={ocupado || !code.trim()}>Validar entrada</button><button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => setLeitor(true)}>Ler QR</button></Botoes>
    {leitor && createPortal(<LeitorQr fechar={() => setLeitor(false)} aoLer={(c) => { setLeitor(false); entrar(c); }} />, document.body)}</form>;
}
const Evento = ({ p: { e, fee } }) => {
  const [convite, setConvite] = useState(false);
  const bruto = (e.sold || 0) * Number(e.price || 0);
  return <><Numeros n={[[`${e.sold || 0}/${e.capacity}`, 'Bilhetes'], [mt(bruto), 'Vendido'], [mt(Math.round(bruto * (100 - (fee || 0)) / 100)), `Para si (taxa ${fee || 0}%)`]]} />
    <div className="fl-barra"><i style={{ width: `${e.capacity ? Math.min(100, ((e.sold || 0) / e.capacity) * 100) : 0}%` }} /></div>
    <Grupo><Item t="Estado" v={EV[e.status] || e.status} /><Item t="Data" v={dia(e.startsAt)} /><Item t="Local" d={e.place} /><Item t="Preço" v={Number(e.price) ? mt(e.price) : 'Grátis'} /></Grupo>
    {e.status === 'APROVADO' && <Entrada id={e.id} />}
    <Botoes>{e.status !== 'CANCELADO' && <button type="button" className="btn btn-ghost" onClick={() => setConvite(true)}>Convite com QR</button>}<a className="btn btn-ghost" href="/eventos">Gerir o evento</a></Botoes>
    {convite && <ConviteEvento e={e} fechar={() => setConvite(false)} />}
    <Texto>Se o evento for cancelado, todos os compradores são reembolsados.</Texto></>;
};
const Bilhetes = ({ abrir }) => <Dados de="/events">{(d) => (d.tickets?.length ? <Grupo>{d.tickets.map((t) => <Item key={t.id} ico="box" t={t.event?.title} d={dia(t.event?.startsAt)} v={t.usedAt ? 'Usado' : 'Válido'} onClick={() => abrir('bilhete', { t })} />)}</Grupo> : <Nada>Ainda não tem bilhetes.</Nada>)}</Dados>;
const Bilhete = ({ p: { t } }) => <><MeuBilhete t={t} /><Grupo><Item t="Estado" v={t.usedAt ? 'Usado' : 'Válido'} /></Grupo></>;
function Simular({ p }) {
  const [preco, setPreco] = useState(''), [n, setN] = useState(10);
  const bruto = Number(preco) * Number(n);
  return <><Num rotulo="Preço (MT)" valor={preco} mudar={setPreco} /><Num rotulo={`${p.titulo} vendidos`} valor={n} mudar={setN} />
    <Numeros n={[[mt(bruto), 'Vendas'], [mt(Math.round(bruto * (p.fee || 0) / 100)), `Taxa ${p.fee || 0}%`], [mt(Math.round(bruto * (100 - (p.fee || 0)) / 100)), 'Recebe']]} /></>;
}

/* ── Cursos ── */
const TIPO = { AULA: 'Aula', CURSO: 'Curso', MENTORIA: 'Mentoria', LIVRO: 'Livro', OUTRO: 'Outro' };
const Aprender = ({ abrir }) => <Dados de="/learn">{(d) => {
  const m = d.mine || [];
  return <><Numeros n={[[m.length, 'Conteúdos seus'], [d.bought?.length || 0, 'Na biblioteca']]} />
    <Botoes><a className="btn btn-primary" href="/aprender">Publicar conteúdo</a></Botoes>
    <Grupo><Item ico="book" t="O que ensino" v={m.length} onClick={() => abrir('cursos-meus')} /><Item ico="box" t="A minha biblioteca" v={d.bought?.length || 0} onClick={() => abrir('biblioteca')} /><Item ico="sparkle" t="Simular a receita" onClick={() => abrir('simular', { fee: d.feePct, titulo: 'Alunos' })} /></Grupo></>;
}}</Dados>;
const CursosMeus = ({ abrir }) => <Dados de="/learn">{(d) => (d.mine?.length ? <Grupo>{d.mine.map((i) => <Item key={i.id} ico="book" t={i.title} d={TIPO[i.type] || i.type} v={mt(i.price || 0)} onClick={() => abrir('curso', { i, fee: d.feePct })} />)}</Grupo> : <Nada>Ainda não publicou conteúdos.</Nada>)}</Dados>;
const Curso = ({ p: { i, fee }, abrir }) => <>
  <Numeros n={[[mt(i.price || 0), 'Preço'], [mt(Math.round(Number(i.price || 0) * (100 - (fee || 0)) / 100)), 'Recebe por venda']]} />
  <Grupo><Item t="Tipo" v={TIPO[i.type] || i.type} />{i.startsAt && <Item t="Começa" v={dia(i.startsAt)} />}{i.seats ? <Item t="Lugares" v={i.seats} /> : null}{i.active === false && <Item t="Estado" v="Oculto" />}</Grupo>
  {i.description && <Texto>{i.description}</Texto>}
  <Grupo><Item ico="sparkle" t="Simular a receita" onClick={() => abrir('simular', { fee, titulo: 'Alunos' })} /></Grupo>
</>;
const Biblioteca = ({ abrir }) => <Dados de="/learn">{(d) => (d.bought?.length ? <Grupo>{d.bought.map((p) => <Item key={p.id} ico="book" t={p.item?.title || 'Conteúdo'} d={dia(p.createdAt)} onClick={() => abrir('licao', { p })} />)}</Grupo> : <Nada>A sua biblioteca está vazia.</Nada>)}</Dados>;
const Licao = ({ p: { p } }) => <><Texto>{String(p.item?.content || 'Sem conteúdo para mostrar.').split(/(https:\/\/\S+)/g).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x))}</Texto><Botoes><a className="btn btn-ghost" href="/aprender">Ir ao Soko Learn</a></Botoes></>;

export const OPORTUNIDADES = {
  vagas: { titulo: 'Soko Jobs', C: Vagas }, 'vagas-minhas': { titulo: 'As minhas vagas', C: VagasMinhas }, vaga: { titulo: (p) => p.nome, C: Vaga },
  candidaturas: { titulo: 'Candidaturas', C: Candidaturas }, candidatura: { titulo: (p) => p.nome, C: Candidatura }, enviadas: { titulo: 'Candidaturas enviadas', C: Enviadas },
  'vagas-guia': { titulo: 'Como funcionam as vagas', C: VagasGuia }, eventos: { titulo: 'Soko Events', C: Eventos }, 'eventos-meus': { titulo: 'Os meus eventos', C: EventosMeus },
  evento: { titulo: (p) => p.e.title, C: Evento }, bilhetes: { titulo: 'Os meus bilhetes', C: Bilhetes }, bilhete: { titulo: 'Bilhete', C: Bilhete },
  simular: { titulo: 'Simular a receita', C: Simular }, aprender: { titulo: 'Soko Learn', C: Aprender }, 'cursos-meus': { titulo: 'O que ensino', C: CursosMeus },
  curso: { titulo: (p) => p.i.title, C: Curso }, biblioteca: { titulo: 'A minha biblioteca', C: Biblioteca }, licao: { titulo: (p) => p.p.item?.title || 'Conteúdo', C: Licao },
};
