'use client';
import { rascunho } from '@/lib/rascunho-form';
import Ajuda from '@/components/ecossistema/Ajuda';
import Link from 'next/link';
import Partilhar from '@/components/ui/Partilhar';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { uuid } from '@/lib/dinheiro';
import { juntarCampos } from '@/lib/juntar-campos';
import { avisar } from '@/lib/avisos';
import { useAbrirItem } from '@/lib/abrir-item';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import Camada from '@/components/ui/Camada';
import { numeroWa } from '@/lib/orcamento';
import { Estado, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo, Chips, Procura } from '@/components/mk/Pecas';

const CONTRATOS = ['Tempo inteiro', 'Meio período', 'Temporário', 'Estágio', 'Biscate'];
const ESTADOS = { ENVIADA: ['Enviada', 'neutro'], VISTA: ['Vista', 'neutro'], PRE_SELECIONADA: ['Pré-selecionado', 'aviso'], ACEITE: ['Aceite', 'bom'], RECUSADA: ['Recusada', 'mau'] };
const dados = (el) => Object.fromEntries(new FormData(el));
const EXTRA = [['skills', 'Competências'], ['education', 'Escolaridade'], ['experience', 'Experiência']];

export default function Vagas() {
  const consulta = useContext(ConsultaFolha);
  const { user } = useSession();
  const [pagar, folha] = usePagamento();
  const vagas = useDados('/jobs'), minhas = useDados('/jobs/mine');
  const recarregar = () => Promise.all([vagas.carregar(), minhas.carregar()]);
  const { ocupado, msg, correr, limpar } = useAccao(recarregar);
  const [aba, setAba] = useState('ver');
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a); }, []);
  const [q, setQ] = useState(''), [tipo, setTipo] = useState('');
  // Vagas guardadas ficam só neste dispositivo.
  const [guardadas, setGuardadas] = useState([]), [soGuardadas, setSoGuardadas] = useState(false);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem('sk_vagas_guardadas') || '[]'); if (Array.isArray(v)) setGuardadas(v); } catch {} }, []);
  const guardar = (id) => setGuardadas((v) => { const n = v.includes(id) ? v.filter((x) => x !== id) : [...v, id]; try { localStorage.setItem('sk_vagas_guardadas', JSON.stringify(n)); } catch {} return n; });
  const [alvo, setAlvo] = useState(null);
  const [feitas, setFeitas] = useState([]);
  const [candidato, setCandidato] = useState('');
  const [fase, setFase] = useState('');
  const [pedidoId, setPedidoId] = useState(uuid);

  useAbrirItem(vagas.d?.jobs, setAlvo);
  const todas = vagas.d?.jobs || [];
  const busca = q.trim().toLowerCase();
  const lista = todas.filter((j) => !soGuardadas || guardadas.includes(j.id)).filter((j) => !tipo || j.contract === tipo).filter((j) => !busca || `${j.title} ${j.company} ${j.zone}`.toLowerCase().includes(busca));
  const retirar = async (j) => { if (await perguntar(`Retirar a vaga "${j.title}"?`, { perigo: true })) correr(() => request('DELETE', `/jobs/${j.id}`), 'Vaga retirada.'); };

  const publicar = async (e) => {
    e.preventDefault(); const el = e.currentTarget;
    const v = dados(el);
    const description = juntarCampos(v.description, EXTRA.map(([k, r]) => [r, v[k]]));
    EXTRA.forEach(([k]) => delete v[k]);
    if (!v.salary) delete v.salary;
    if (description.length > 2000) return avisar('A descrição e os requisitos juntos passam das 2000 letras. Encurte um pouco.', 'warn');
    if (await correr(() => request('POST', '/jobs', { body: { ...v, description, pedidoId } }), 'Vaga publicada. Fica visível por 30 dias.')) { el.reset(); setPedidoId(uuid()); setAba('minhas'); }
  };
  const candidatar = async (e) => {
    e.preventDefault(); const v = dados(e.currentTarget), j = alvo;
    if (await correr(() => request('POST', `/jobs/${j.id}/apply`, { body: v }), 'Candidatura enviada. Acompanhe o estado em "As minhas".')) { setFeitas((f) => [...f, j.id]); setAlvo(null); }
  };

  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Vagas'], ['minhas', 'Minhas vagas']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Titulo icone="briefcase" titulo="Soko Jobs" frase="Encontre a sua próxima oportunidade." />
      <Ajuda modulo="jobs" />
      {!alvo && <Mensagem m={msg} />}

      {aba === 'ver' && (<>
        <Procura valor={q} mudar={setQ} texto="Pesquisar vagas..." />
        <Chips rotulo="Tipo de trabalho" opcoes={['', ...CONTRATOS].map((c) => [c, c || 'Todos'])} valor={tipo} mudar={setTipo} />
        <Estado d={vagas.d} erro={vagas.erro} tentar={vagas.carregar} />
        {guardadas.length > 0 && <button type="button" className="mk-perigo" aria-pressed={soGuardadas} onClick={() => setSoGuardadas((x) => !x)}>{soGuardadas ? 'Ver todas as vagas' : 'Ver vagas guardadas'}</button>}
        {vagas.d && !lista.length && <p className="mk-vazio">{todas.length ? 'Nada encontrado.' : 'Ainda não há vagas.'}</p>}
        {lista.map((j) => (
          <article key={j.id} className="mk-caixa">
            <div className="mk-fila">
              <div className="mk-cresce">
                <b>{j.title}</b><b>{j.company}</b>
                <span className="mk-sub"><Icone n="pin" s={12} w={2} /> {j.zone} • {j.contract}</span>
                {j.salary && <span className="mk-sub">{j.salary}</span>}
                {j.expiresAt && new Date(j.expiresAt) > new Date() && <span className="mk-sub">Termina em {Math.ceil((new Date(j.expiresAt) - Date.now()) / 864e5)} dia(s)</span>}
                <span><Partilhar titulo={`${j.title}, ${j.company}`} caminho={`/vagas?abrir=${j.id}`} /></span>
<Link className="mk-btn mk-btn--cinza mk-mini" href={`/anuncios/novo?soko=${encodeURIComponent(`/vagas?abrir=${j.id}`)}`}>Publicar no feed</Link>
                {j.featured && <span className="mk-estado mk-estado--azul">Em destaque</span>}
              </div>
              {feitas.includes(j.id) ? <span className="mk-estado mk-estado--bom">Enviada</span> : <button type="button" className="mk-btn mk-btn--suave mk-mini" onClick={() => { limpar(); setAlvo(j); }}>Candidatar-me</button>}
            </div>
            <details><summary>Ver detalhes</summary>
              <p className="mk-sub" style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{j.description}</p>
              <div style={{ display: 'flex', gap: 8 }}><button type="button" className="mk-btn mk-btn--cinza mk-mini" aria-pressed={guardadas.includes(j.id)} onClick={() => guardar(j.id)}>{guardadas.includes(j.id) ? 'Guardada' : 'Guardar'}</button></div>
              {user?.role === 'ADMIN' && <button type="button" className="mk-perigo" disabled={ocupado} onClick={() => retirar(j)}>Retirar (admin)</button>}
            </details>
          </article>
        ))}
      </>)}

      {aba === 'minhas' && <button type="button" className="mk-btn" onClick={() => setAba('publicar')}><Icone n="plus" s={17} w={2.4} /> Publicar vaga</button>}
      {aba === 'publicar' && (
        <form className="sv-card" onSubmit={publicar} {...rascunho(`vaga_${user?.id || 'anon'}`)}>
          <Campo rotulo="Cargo" name="title" required maxLength={100} placeholder="Ex.: Vendedor de balcão" />
          <Campo rotulo="Empresa ou loja" name="company" required maxLength={80} />
          <Campo rotulo="Zona" name="zone" required maxLength={60} placeholder="Ex.: Maputo, Alto Maé" />
          <Campo rotulo="Tipo de trabalho" name="contract" como="select">{CONTRATOS.map((c) => <option key={c}>{c}</option>)}</Campo>
          <Campo rotulo="Descrição" name="description" como="textarea" rows={5} required maxLength={2000} placeholder="O que a pessoa vai fazer e o horário." />
          <Campo rotulo="Competências (opcional)" name="skills" maxLength={200} placeholder="Ex.: atendimento, caixa" />
          <Campo rotulo="Escolaridade (opcional)" name="education" maxLength={100} placeholder="Ex.: 10.ª classe" />
          <Campo rotulo="Experiência (opcional)" name="experience" maxLength={100} placeholder="Ex.: 1 ano em loja" />
          <Campo rotulo="Salário (opcional)" name="salary" maxLength={60} placeholder="Ex.: 8 000 a 10 000 MT por mês" />
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar grátis'}</button>
          <small className="sv-ajuda">Fica activa 30 dias. Até 5 vagas ao mesmo tempo, ou 20 com o Sokofy Pro.</small>
        </form>
      )}

      {aba === 'minhas' && (<>
        <Estado d={minhas.d} erro={minhas.erro} tentar={minhas.carregar} />
        {minhas.d && !minhas.d.jobs?.length && !minhas.d.sent?.length && <p className="mk-vazio">As vagas que publicar e as candidaturas que enviar aparecem aqui.</p>}
        {minhas.d?.jobs?.length > 0 && (() => {
          const todasC = minhas.d.jobs.flatMap((j) => j.applications.map((c) => [j.title, c.name, c.phone, c.status, String(c.createdAt || '').slice(0, 10)]));
          return (<>
            <Estatisticas itens={[['Vagas', minhas.d.jobs.length], ['Activas', minhas.d.jobs.filter((j) => j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date()).length], ['Candidaturas', todasC.length]]} />
            {todasC.length > 0 && <>
              <input type="search" className="input" value={candidato} onChange={(e) => setCandidato(e.target.value)} placeholder="Pesquisar candidato" aria-label="Pesquisar candidato" style={{ width: '100%', marginBottom: 8 }} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('candidaturas.csv', [['Vaga', 'Nome', 'Telefone', 'Estado', 'Data'], ...todasC])}>Exportar CSV</button>
            </>}
          </>);
        })()}
        {minhas.d?.jobs?.some((j) => j.applications.length) && (
          <Campo rotulo="Mostrar candidaturas" como="select" value={fase} onChange={(e) => setFase(e.target.value)}>
            <option value="">Todos os estados</option>
            {Object.entries(ESTADOS).map(([k, [t]]) => <option key={k} value={k}>{t} ({minhas.d.jobs.reduce((s, j) => s + j.applications.filter((c) => c.status === k).length, 0)})</option>)}
          </Campo>
        )}
        {minhas.d?.jobs?.map((j) => {
          const activa = j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date();
          return (
            <article key={j.id} className="sv-card">
              <div className="sv-topo"><div><h2>{j.title}</h2><small>{j.applications.length} candidaturas</small></div><Etiqueta tom={activa ? 'bom' : 'neutro'}>{activa ? 'Activa' : j.status === 'ACTIVA' ? 'Expirada' : 'Retirada'}</Etiqueta></div>
              {activa && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <small>{new Date(j.featuredUntil) > new Date() ? `Em destaque até ${new Date(j.featuredUntil).toLocaleDateString('pt-MZ')}. Prolongar:` : 'Destacar no topo:'}</small>
                {Object.entries(vagas.d?.featurePrices || {}).map(([days, preco]) => <button key={days} type="button" className="btn btn-ghost btn-sm" onClick={() => pagar({
                  titulo: 'Vaga em destaque', detalhe: `${days} dias: ${j.title}`, preco, nota: 'Retirar a vaga não devolve o valor do destaque.',
                  enviar: (pedidoId) => request('POST', `/jobs/${j.id}/feature`, { body: { days: Number(days), pedidoId }, tries: 1 }),
                  sucesso: 'A sua vaga está em destaque.', depois: recarregar,
                })}>{days} dias · {preco} MT</button>)}
              </div>}
              {j.applications.filter((c) => String(c.name || '').toLowerCase().includes(candidato.trim().toLowerCase()) && (!fase || c.status === fase)).map((c) => (
                <div key={c.id} className="sv-card">
                  <div className="sv-topo"><div><h3>{c.name}</h3><small>{c.phone}{c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString('pt-MZ')}` : ''}</small></div><a className="btn btn-ghost btn-sm" href={`tel:${c.phone}`}>Ligar</a></div>
                  <p>{c.message}</p>
                  {numeroWa(c.phone) && <a href={`https://wa.me/${numeroWa(c.phone)}`} target="_blank" rel="noopener noreferrer">Escrever no WhatsApp</a>}
                  {c.cvUrl && <a href={c.cvUrl} target="_blank" rel="noopener noreferrer">Ver CV</a>}
                  <Campo rotulo="Estado da candidatura" como="select" value={c.status} disabled={ocupado} onChange={(e) => correr(() => request('PATCH', `/jobs/applications/${c.id}`, { body: { status: e.target.value } }), 'Estado actualizado.')}>
                    {Object.entries(ESTADOS).map(([k, [t]]) => <option key={k} value={k} disabled={k === 'ENVIADA'}>{t}</option>)}
                  </Campo>
                </div>
              ))}
              {j.status === 'ACTIVA' && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => retirar(j)}>Retirar vaga</button>}
            </article>
          );
        })}
        {minhas.d?.sent?.map((s) => {
          const [t, tom] = ESTADOS[s.status] || [s.status, 'neutro'];
          return <article key={s.id} className="sv-card"><div className="sv-topo"><div><h3>{s.job.title}</h3><small>{s.job.company} · {s.createdAt ? `enviada a ${new Date(s.createdAt).toLocaleDateString('pt-MZ')}` : 'a sua candidatura'}</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div></article>;
        })}
      </>)}

      {alvo && (
        <Camada titulo="Candidatar-me" sub={`${alvo.title} · ${alvo.company}`} fechar={() => setAlvo(null)}>
          <form onSubmit={candidatar}>
            <Mensagem m={msg} />
            <Campo rotulo="O seu nome" name="name" required maxLength={80} defaultValue={user?.name || ''} />
            <Campo rotulo="Telefone" name="phone" inputMode="tel" required maxLength={20} defaultValue={user?.phone || ''} placeholder="84xxxxxxx" />
            <Campo rotulo="Porque é a pessoa certa?" name="message" como="textarea" rows={4} required maxLength={1000} placeholder="Experiência e disponibilidade." />
            <Campo rotulo="Link do CV (opcional)" name="cvUrl" type="url" placeholder="https://" />
            <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Enviar candidatura'}</button>
          </form>
        </Camada>
      )}
      {folha}
    </Tela>
  );
}
