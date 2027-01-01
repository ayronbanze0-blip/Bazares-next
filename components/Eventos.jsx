'use client';
import ProblemaPagamento from '@/components/ProblemaPagamento';
import Camada from '@/components/ui/Camada';
import { comprimir } from '@/lib/imagem';
import { OpcoesEvento } from '@/components/FolhasLote2';
import PublicarComo from '@/components/business/PublicarComo';
import { rascunho } from '@/lib/rascunho-form';
import Ajuda from '@/components/ecossistema/Ajuda';
import Link from 'next/link';
import Partilhar from '@/components/ui/Partilhar';
import { baixarIcs } from '@/lib/ics';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { partilharLigacao } from '@/lib/partilhar';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar, pedir } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { MeuBilhete, ConviteEvento } from '@/components/eventos/Bilhete';
import { useAbrirItem } from '@/lib/abrir-item';
import { useRouter } from 'next/navigation';
import Participantes from '@/components/eventos/Participantes';
import TiposBilhete from '@/components/eventos/TiposBilhete';
import Denunciar from '@/components/ui/Denunciar';
import LeitorQr from '@/components/comercio/LeitorQr';
import { juntarCampos } from '@/lib/juntar-campos';
import { avisar } from '@/lib/avisos';
import Icone from '@/components/Icone';
import { SimuladorReceita, ContasEvento } from '@/components/ecossistema/Simuladores';
import { Estado, Campo, Etiqueta, Mensagem, useDados, useAccao } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo, Procura } from '@/components/mk/Pecas';

const hora = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });
const Dia = ({ d }) => <span className="sv-data"><b>{new Date(d).getDate()}</b><span>{new Date(d).toLocaleDateString('pt-MZ', { month: 'short' }).replace('.', '')}</span></span>;
const ESTADO = { APROVADO: ['À venda', 'bom'], PENDENTE: ['Em análise', 'aviso'], CANCELADO: ['Cancelado', 'mau'], LIQUIDADO: ['Pago a si', 'neutro'] };

function EditarEvento({ e, fechar }) {
  const local = (d) => new Date(new Date(d) - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const [v, setV] = useState({ title: e.title, place: e.place, startsAt: local(e.startsAt), description: e.description });
  const [estado, setEstado] = useState('');
  const campo = (k, rotulo, extra) => <label className="u-caption">{rotulo}<input className="input" style={{ width: '100%' }} value={v[k]} onChange={(x) => setV({ ...v, [k]: x.target.value })} {...extra} /></label>;
  const guardar = async () => {
    setEstado('A guardar…');
    try { await request('POST', `/events/${e.id}/edit`, { body: { ...v, startsAt: new Date(v.startsAt).toISOString() } }); location.reload(); }
    catch (x) { setEstado(x?.message || 'Não foi possível guardar.'); }
  };
  return (<Camada titulo="Editar ou adiar" fechar={fechar}>
    {campo('title', 'Nome')}{campo('place', 'Local')}{campo('startsAt', 'Data e hora', { type: 'datetime-local' })}{campo('description', 'Descrição')}
    <p className="u-caption" role="status">{estado || 'Se mudar a data ou o local, quem tem bilhete é avisado.'}</p>
    <button type="button" className="btn btn-primary btn-block" onClick={guardar}>Guardar alterações</button>
  </Camada>);
}

export default function Eventos() {
  const consulta = useContext(ConsultaFolha);
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/events');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const router = useRouter();
  const [aba, setAba] = useState('ver');
  const [editar, setEditar] = useState(null);
  const [busca, setBusca] = useState(''), [tipo, setTipo] = useState('');
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a === 'bilhetes' ? 'meus' : a); }, []);
  const [sel, setSel] = useState(null);
  const [porta, setPorta] = useState(null);
  const [convite, setConvite] = useState(null);
  const [preco, setPreco] = useState('');
  const [tipos, setTipos] = useState([]);
  const admin = user?.role === 'ADMIN';
  const agora = new Date();

  useAbrirItem(d?.events, (e) => router.push(`/eventos/${e.id}`));
  const entrada = (id, code) => correr(() => request('POST', `/events/${id}/checkin`, { body: { code } }), (r) => `Entrada válida: ${r?.data?.name || ''}`);
  const escrever = async (id) => { const code = (await pedir('Código do bilhete:'))?.trim().toLowerCase(); if (code) entrada(id, code); };
  const cancelar = async (e) => { if (await perguntar(`Cancelar "${e.title}" e reembolsar todos?`)) correr(() => request('POST', `/events/${e.id}/cancel`, { body: {} }), 'Evento cancelado e bilhetes reembolsados.'); };
  const liquidar = async (e) => { if (await perguntar(`Pagar ao organizador de "${e.title}"?`)) correr(() => request('POST', `/events/${e.id}/settle`, { body: {} }), 'Repasse feito.'); };
  const publicar = async (ev) => {
    ev.preventDefault(); const el = ev.currentTarget, v = Object.fromEntries(new FormData(el));
    const { organizerInfo, endsInfo, categoriaInfo, regrasInfo, modalidade, contactos, bilhete, beneficios, ...base } = v;
    const description = juntarCampos(base.description, [['Categoria', categoriaInfo], ['Organizador', organizerInfo], ['Regras', regrasInfo], ['Modalidade', modalidade], ['Contactos', contactos], ['Bilhete', bilhete], ['Benefícios do bilhete', beneficios], ['Termina', endsInfo && hora(endsInfo)]]);
    if (endsInfo && new Date(endsInfo) <= new Date(base.startsAt)) return avisar('O fim tem de ser depois do início.', 'warn');
    if (description.length > 2000) return avisar('A descrição passa das 2000 letras. Encurte um pouco.', 'warn');
    const imagem = el.elements.image.files[0];
    if (!imagem) return avisar('Adicione a imagem do evento.', 'warn');
    const fd = new FormData();
    Object.entries({ ...base, description, category: categoriaInfo, startsAt: new Date(base.startsAt).toISOString(), salesEndAt: base.salesEndAt ? new Date(base.salesEndAt).toISOString() : '', ticketTypes: tipos }).forEach(([k, val]) => fd.append(k, typeof val === 'object' ? JSON.stringify(val) : val));
    fd.append('image', await comprimir(imagem).catch(() => imagem), imagem.name);
    if (await correr(() => request('POST', '/events', { body: fd, timeout: 90000, tries: 1 }), 'Evento publicado. Já pode vender bilhetes.')) { el.reset(); setPreco(''); setTipos([]); }
  };
  const recebe = Number(preco) > 0 && d ? Math.round(Number(preco) * (100 - d.feePct)) / 100 : 0;

  const passa = (e) => `${e.title} ${e.place}`.toLowerCase().includes(busca.trim().toLowerCase());
  const eventos = (d?.events || []).filter(passa);
  const e = eventos.find((x) => x.id === sel) || eventos.find((x) => new Date(x.startsAt) > agora) || eventos[0];
  const fechado = e?.salesEndAt && new Date(e.salesEndAt) <= agora;
  const aberto = e && e.status === 'APROVADO' && !fechado && new Date(e.startsAt) > agora, lugares = e ? e.capacity - e.sold : 0;
  const organizador = e && (e.organizer?.name || e.seller?.name || e.organizerName);
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Eventos'], ['meus', 'Meus eventos']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Titulo icone="calendar" titulo="Soko Events" frase="Participe dos melhores eventos." />
      <Ajuda modulo="events" />
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'ver' && (<>
        {d.events?.length > 3 && <Procura valor={busca} mudar={setBusca} texto="Procurar por nome ou local" />}
        {!e && <p className="mk-vazio">Sem eventos por agora.</p>}
        {e && <>
          <article className="mk-caixa mk-evento">
            {e.imageUrl ? <img className="mk-banner" src={e.imageUrl} alt="" /> : <div className="mk-banner" />}
            <div>
              <h3>{e.title}</h3>
              {e.publisherName && <small>Por {e.publisherName}</small>}
              <span className="mk-dado"><Icone n="calendar" s={16} /> {new Date(e.startsAt).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short', year: 'numeric' })} • {new Date(e.startsAt).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="mk-dado"><Icone n="pin" s={16} /> {e.place}</span>
              <span className={`mk-estado ${e.price > 0 ? 'mk-estado--azul' : 'mk-estado--bom'}`}>{e.price > 0 ? mt(e.price) : 'Gratuito'}</span>
              {e.category && <small>{e.category}</small>}
              {fechado && <Etiqueta tom="neutro">Vendas fechadas</Etiqueta>}
              <h4 className="mk-h">Sobre o evento</h4>
              <p className="mk-sub">{e.description}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Partilhar titulo={e.title} caminho={`/eventos?abrir=${e.id}`} />
<Link className="mk-btn mk-btn--cinza mk-mini" href={`/anuncios/novo?soko=${encodeURIComponent(`/eventos?abrir=${e.id}`)}`}>Publicar no feed</Link>
                {new Date(e.startsAt) > agora && e.status === 'APROVADO' && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarIcs({ id: e.id, titulo: e.title, inicio: e.startsAt, nota: e.place })}>Juntar ao calendário</button>}
              </div>
              {organizador && <p className="mk-sub">Organizador<br /><b>{organizador}</b></p>}
              {aberto && lugares > 0 && lugares <= 20 && <p className="mk-sub">Só restam {lugares} lugares.</p>}
            </div>
          </article>
          {aberto && (lugares > 0
            ? <Link className="mk-btn" href={`/eventos/${e.id}`}>{e.price > 0 ? 'Comprar bilhete' : 'Confirmar presença'}</Link>
            : <Etiqueta tom="mau">Esgotado</Etiqueta>)}
          <OpcoesEvento e={e} />
          {e.organizerId !== user?.id && <Denunciar key={e.id} tipo="EVENT" id={e.id} />}
          {admin && <div className="mk-duo">
            {e.status === 'APROVADO' && new Date(e.startsAt) < agora && <button type="button" className="mk-btn mk-btn--cinza" disabled={ocupado} onClick={() => liquidar(e)}>Pagar ao organizador</button>}
            <button type="button" className="mk-btn mk-btn--cinza" disabled={ocupado} onClick={() => cancelar(e)}>Cancelar (admin)</button>
          </div>}
          {eventos.length > 1 && <><h3 className="mk-h">Outros eventos</h3>{eventos.filter((x) => x.id !== e.id).map((x) => (
            <button key={x.id} type="button" className="mk-curso" onClick={() => { setSel(x.id); window.scrollTo(0, 0); }}><span className="mk-cresce mk-fila" style={{ flexDirection: 'column', alignItems: 'flex-start' }}><b>{x.title}</b><span className="mk-sub">{hora(x.startsAt)} · {x.place}</span></span></button>
          ))}</>}
        </>}
      </>)}

      {d && aba === 'meus' && <h3 className="mk-h">Meus bilhetes</h3>}
      {d && aba === 'meus' && (d.tickets?.length ? d.tickets.map((t) => (
        <article key={t.id} className="sv-card">
          <MeuBilhete t={t} />
          {t.price > 0 && <ProblemaPagamento tipo="TICKET" id={t.id} titulo={t.event.title} />}
          {!t.usedAt && new Date(t.event.startsAt) > new Date() && new Date(t.event.dateChangedAt || 0) > new Date(t.createdAt) && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={async () => { const taxa = d.refundFeePct, volta = Math.round(t.price * (100 - taxa)) / 100; if (await perguntar(`A data mudou. Recebe ${mt(volta)}; a taxa de ${taxa}% não volta e o bilhete deixa de valer.`)) correr(() => request('POST', `/events/${t.event.id}/tickets/${t.id}/withdraw`, { body: {} }), 'Reembolso feito.'); }}>Pedir reembolso</button>}
          {!t.usedAt && new Date(t.event.startsAt) > new Date() && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarIcs({ id: t.id, titulo: t.event.title, inicio: t.event.startsAt, nota: t.event.place })}>Juntar ao calendário</button>}
        </article>
      )) : <p className="mk-vazio">Ainda não tem bilhetes.</p>)}

      {d && aba === 'meus' && (<>
        <SimuladorReceita taxa={d.feePct} />
        <form className="sv-card" onSubmit={publicar} {...rascunho(`evento_${user?.id || 'anon'}`)}>
          <h2>Novo evento</h2>
          <label htmlFor="ev-img">Imagem do evento</label><input id="ev-img" name="image" type="file" accept="image/*" required />
          <Campo rotulo="Nome do evento" name="title" required maxLength={100} />
          <Campo rotulo="Local" name="place" required maxLength={120} />
          <Campo rotulo="Data e hora" name="startsAt" type="datetime-local" required />
          <Campo rotulo="Fecho das vendas (opcional)" name="salesEndAt" type="datetime-local" />
          <Campo rotulo="Termina em (opcional)" name="endsInfo" type="datetime-local" />
          <PublicarComo name="publishAs" nomear={(form, n) => { form.elements.organizerInfo.value = n; }} />
          <Campo rotulo="Organizador (opcional)" name="organizerInfo" maxLength={100} />
          <Campo rotulo="Categoria (opcional)" name="categoriaInfo" como="select"><option value="">Não indicar</option>{['Música', 'Festival', 'Conferência', 'Formação', 'Desporto', 'Cultura', 'Negócios', 'Entretenimento', 'Religioso', 'Comunitário'].map((c) => <option key={c}>{c}</option>)}</Campo>
          <Campo rotulo="Regras de participação (opcional)" name="regrasInfo" maxLength={300} />
          <Campo rotulo="Modalidade" name="modalidade" como="select"><option value="">Não indicar</option>{['Presencial','Online','Presencial e online'].map((o) => <option key={o}>{o}</option>)}</Campo>
          <Campo rotulo="Contactos" name="contactos" inputMode="tel" maxLength={60} />
          <h3 className="mk-h">Bilhete</h3>
          <Campo rotulo="Nome do bilhete" name="bilhete" maxLength={40} placeholder="Ex.: Normal" />
          <Campo rotulo="O que o bilhete inclui" name="beneficios" maxLength={200} />
          {!tipos.length && <Campo rotulo="Preço do bilhete em MT (0 = grátis)" name="price" type="number" inputMode="decimal" min="0" max="100000" step="0.01" required value={preco} onChange={(e) => setPreco(e.target.value)} ajuda={recebe ? `Recebe ${mt(recebe)} por bilhete (comissão ${d.feePct}%), depois do evento.` : `Comissão de ${d.feePct}% nos bilhetes pagos.`} />}
          <TiposBilhete tipos={tipos} mudar={setTipos} />
          <Campo rotulo="Limite por comprador (opcional)" name="maxPerBuyer" type="number" inputMode="numeric" min="1" max="100" />
          {!tipos.length && <Campo rotulo="Lugares" name="capacity" type="number" inputMode="numeric" min="1" max="5000" required />}
          <Campo rotulo="Descrição e regras" name="description" como="textarea" rows={4} required maxLength={2000} />
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar evento'}</button>
        </form>
        {d.mine?.length > 0 && (() => {
          const validos = d.mine.filter((e) => e.status !== 'CANCELADO');
          const vendidos = validos.reduce((s, e) => s + Number(e.sold || 0), 0), lugares = validos.reduce((s, e) => s + Number(e.capacity || 0), 0);
          return (<>
            <Estatisticas itens={[['Eventos', d.mine.length], ['Bilhetes vendidos', vendidos], ['Ocupação', lugares ? `${Math.round(vendidos / lugares * 100)}%` : '—'], ...(validos.some((e) => e.ticketTypes) ? [] : [['Bilhetes × preço', mt(validos.reduce((s, e) => s + Number(e.sold || 0) * Number(e.price || 0), 0))]])]} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('eventos.csv', [['Evento', 'Data', 'Vendidos', 'Lugares', 'Preço', 'Estado'], ...d.mine.map((e) => [e.title, String(e.startsAt).slice(0, 10), e.sold, e.capacity, e.price, e.status])])}>Exportar CSV</button>
          </>);
        })()}
        {d.mine?.map((e) => {
          const [t, tom] = ESTADO[e.status] || [e.status, 'neutro'];
          return (
            <article key={e.id} className="sv-card">
              <div className="sv-topo"><Dia d={e.startsAt} /><div><h2>{e.title}</h2><small>{e.sold} de {e.capacity} vendidos</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div>
              {e.status === 'APROVADO' && (<div className="sv-botoes">
                <button type="button" className="btn btn-primary" onClick={() => setPorta(e.id)}><Icone n="search" s={15} w={2} /> Ler bilhetes</button>
                <button type="button" className="btn btn-ghost" onClick={() => escrever(e.id)}>Escrever código</button>
              </div>)}
              {!e.ticketTypes && <ContasEvento e={e} taxa={d.feePct} />}
              <Participantes evento={e} mudou={carregar} />
              {e.status !== 'CANCELADO' && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConvite(e)}>Convite com QR e desenho do bilhete</button>}
              {['PENDENTE', 'APROVADO'].includes(e.status) && new Date(e.startsAt) > new Date() && <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditar(e)}>Editar ou adiar</button>}
              {['PENDENTE', 'APROVADO'].includes(e.status) && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => cancelar(e)}>Cancelar evento</button>}
            </article>
          );
        })}
      </>)}
      {porta && <LeitorQr fechar={() => setPorta(null)} aoLer={(code) => { setPorta(null); if (code) entrada(porta, code); }} />}
      {convite && <ConviteEvento e={convite} fechar={() => setConvite(null)} />}
      {editar && <EditarEvento e={editar} fechar={() => setEditar(null)} />}
    </Tela>
  );
}
