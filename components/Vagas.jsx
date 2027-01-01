'use client';
import VerCv from '@/components/VerCv';
import { EditarVaga } from '@/components/FolhasGerir';
import PublicarComo from '@/components/business/PublicarComo';
import { rascunho } from '@/lib/rascunho-form';
import Ajuda from '@/components/ecossistema/Ajuda';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Partilhar from '@/components/ui/Partilhar';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useState } from 'react';
import { mt } from '@/lib/format';
import Talentos from '@/components/vagas-talentos';
import Entrevista from '@/components/vagas-entrevista';
import Denunciar from '@/components/ui/Denunciar';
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
const ESTADOS = { ENVIADA: ['Enviada', 'neutro'], VISTA: ['Vista', 'neutro'], PRE_SELECIONADA: ['Pré-selecionado', 'aviso'], ACEITE: ['Aceite', 'bom'], RECUSADA: ['Recusada', 'mau'], RETIRADA: ['Retirada', 'neutro'] };
const dados = (el) => Object.fromEntries(new FormData(el));
const EXTRA = [['categoria', 'Categoria'], ['responsabilidades', 'Responsabilidades'], ['requisitos', 'Requisitos'], ['skills', 'Competências'], ['education', 'Escolaridade'], ['experience', 'Experiência'], ['documentos', 'Documentos exigidos'], ['modalidade', 'Modalidade'], ['beneficios', 'Benefícios']];

export default function Vagas() {
  const consulta = useContext(ConsultaFolha);
  const { user } = useSession();
  const [pagar, folha] = usePagamento();
  const vagas = useDados('/jobs'), minhas = useDados('/jobs/mine');
  const recarregar = () => Promise.all([vagas.carregar(), minhas.carregar()]);
  const { ocupado, msg, correr, limpar } = useAccao(recarregar);
  const [aba, setAba] = useState('ver');
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a); }, []);
  const [q, setQ] = useState(''), [tipo, setTipo] = useState(''), [zona, setZona] = useState('');
  // Vagas guardadas ficam só neste dispositivo.
  const [guardadas, setGuardadas] = useState([]), [soGuardadas, setSoGuardadas] = useState(false);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem('sk_vagas_guardadas') || '[]'); if (Array.isArray(v)) setGuardadas(v); } catch {} }, []);
  const guardar = (id) => setGuardadas((v) => { const n = v.includes(id) ? v.filter((x) => x !== id) : [...v, id]; try { localStorage.setItem('sk_vagas_guardadas', JSON.stringify(n)); } catch {} return n; });
  const router = useRouter();
  const [candidato, setCandidato] = useState('');
  const [fase, setFase] = useState('');
  const [pedidoId, setPedidoId] = useState(uuid);
  const [editando, setEditando] = useState(null); // rascunho que está a ser continuado

  useAbrirItem(vagas.d?.jobs, (j) => router.push(`/vagas/${j.id}/candidatar`));
  const todas = vagas.d?.jobs || [];
  const busca = q.trim().toLowerCase();
  const zonas = [...new Set(todas.map((j) => String(j.zone || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  const lista = todas.filter((j) => !zona || String(j.zone || '').trim() === zona).filter((j) => !soGuardadas || guardadas.includes(j.id)).filter((j) => !tipo || j.contract === tipo).filter((j) => !busca || `${j.title} ${j.company} ${j.zone}`.toLowerCase().includes(busca));
  const retirar = async (j) => { if (await perguntar(`Retirar a vaga "${j.title}"?`, { perigo: true })) correr(() => request('DELETE', `/jobs/${j.id}`), 'Vaga retirada.'); };

  const publicar = async (e) => {
    e.preventDefault(); const el = e.currentTarget;
    const draft = e.nativeEvent.submitter?.value === 'rascunho';
    if (draft && !el.elements.title.value.trim()) return avisar('Dê pelo menos um título ao rascunho.', 'warn');
    const v = dados(el);
    const description = juntarCampos(v.description, EXTRA.map(([k, r]) => [r, v[k]]));
    EXTRA.forEach(([k]) => delete v[k]);
    if (v.salaryMin && v.salaryMax && Number(v.salaryMax) < Number(v.salaryMin)) return avisar('O salário máximo é menor que o mínimo.', 'warn');
    if (description.length > 2000) return avisar('A descrição e os requisitos juntos passam das 2000 letras. Encurte um pouco.', 'warn');
    const enviar = () => (editando
      ? request('PUT', `/jobs/drafts/${editando.id}`, { body: { ...v, description, publish: !draft } })
      : request('POST', '/jobs', { body: { ...v, description, pedidoId, draft } }));
    if (await correr(enviar, draft ? 'Rascunho guardado. Só você o vê.' : 'Vaga publicada. Fica visível por 30 dias.')) { el.reset(); setPedidoId(uuid()); setEditando(null); setAba('minhas'); }
  };

  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Vagas'], ['minhas', 'Minhas vagas'], ['talentos', 'Talentos']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Titulo icone="briefcase" titulo="Soko Jobs" frase="Encontre a sua próxima oportunidade." />
      <Ajuda modulo="jobs" />
      <Mensagem m={msg} />

      {aba === 'ver' && (<>
        <Procura valor={q} mudar={setQ} texto="Pesquisar vagas..." />
        <Chips rotulo="Tipo de trabalho" opcoes={['', ...CONTRATOS].map((c) => [c, c || 'Todos'])} valor={tipo} mudar={setTipo} />
        {zonas.length > 1 && <Chips rotulo="Zona" opcoes={['', ...zonas].map((z) => [z, z || 'Todas as zonas'])} valor={zona} mudar={setZona} />}
        <Estado d={vagas.d} erro={vagas.erro} tentar={vagas.carregar} />
        {guardadas.length > 0 && <button type="button" className="mk-perigo" aria-pressed={soGuardadas} onClick={() => setSoGuardadas((x) => !x)}>{soGuardadas ? 'Ver todas as vagas' : 'Ver vagas guardadas'}</button>}
        {vagas.d && !lista.length && <p className="mk-vazio">{todas.length ? 'Nada encontrado.' : 'Ainda não há vagas.'}</p>}
        {lista.map((j) => (
          <article key={j.id} className="mk-caixa">
            <div className="mk-fila">
              <div className="mk-cresce">
                <b>{j.title}</b><b>{j.company}</b>
                <span className="mk-sub"><Icone n="pin" s={12} w={2} /> {j.zone} • {j.contract}</span>
                {(j.salaryMin != null || j.salaryMax != null) && <span className="mk-sub">{[j.salaryMin != null && `desde ${mt(j.salaryMin)}`, j.salaryMax != null && `até ${mt(j.salaryMax)}`].filter(Boolean).join(' ')}</span>}
                {j.openings && <span className="mk-sub">{j.openings} vaga(s)</span>}
                {j.applyBy && <span className="mk-sub">Candidaturas até {new Date(j.applyBy).toLocaleDateString('pt-MZ')}</span>}
                {j.expiresAt && new Date(j.expiresAt) > new Date() && <span className="mk-sub">Termina em {Math.ceil((new Date(j.expiresAt) - Date.now()) / 864e5)} dia(s)</span>}
                <span><Partilhar titulo={`${j.title}, ${j.company}`} caminho={`/vagas?abrir=${j.id}`} /></span>
<Link className="mk-btn mk-btn--cinza mk-mini" href={`/anuncios/novo?soko=${encodeURIComponent(`/vagas?abrir=${j.id}`)}`}>Publicar no feed</Link>
                {j.featured && <span className="mk-estado mk-estado--azul">Em destaque</span>}
              </div>
              <Link className="mk-btn mk-btn--suave mk-mini" href={`/vagas/${j.id}/candidatar`}>Candidatar-me</Link>
            </div>
            <details onToggle={(e) => { if (e.currentTarget.open) request('POST', `/jobs/${j.id}/view`, { body: {} }).catch(() => {}); }}><summary>Ver detalhes</summary>
              <p className="mk-sub" style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{j.description}</p>
              <div style={{ display: 'flex', gap: 8 }}><button type="button" className="mk-btn mk-btn--cinza mk-mini" aria-pressed={guardadas.includes(j.id)} onClick={() => guardar(j.id)}>{guardadas.includes(j.id) ? 'Guardada' : 'Guardar'}</button><Denunciar tipo="JOB" id={j.id} /></div>
              {user?.role === 'ADMIN' && <button type="button" className="mk-perigo" disabled={ocupado} onClick={() => retirar(j)}>Retirar (admin)</button>}
            </details>
          </article>
        ))}
      </>)}

      {aba === 'talentos' && <Talentos user={user} />}

      {aba === 'minhas' && <button type="button" className="mk-btn" onClick={() => { setEditando(null); setAba('publicar'); }}><Icone n="plus" s={17} w={2.4} /> Publicar vaga</button>}
      {aba === 'publicar' && (
        <form key={editando?.id || 'nova'} className="sv-card" onSubmit={publicar} {...(editando ? {} : rascunho(`vaga_${user?.id || 'anon'}`))}>
          <h3 className="mk-h">{editando ? 'Continuar rascunho' : 'A vaga'}</h3>
          <Campo rotulo="Cargo" name="title" defaultValue={editando?.title ?? undefined} required maxLength={100} placeholder="Ex.: Vendedor de balcão" />
          <PublicarComo name="publishAs" para="recrutar" nomear={(form, n) => { form.elements.company.value = n; }} />
          <Campo rotulo="Empresa ou loja" name="company" defaultValue={editando?.company ?? undefined} required maxLength={80} />
          <Campo rotulo="Categoria profissional" name="categoria" como="select"><option value="">Não indicar</option>{['Vendas','Administração','Tecnologia','Restauração','Construção','Transporte','Educação','Saúde','Outra'].map((o) => <option key={o}>{o}</option>)}</Campo>
          <Campo rotulo="Descrição" name="description" defaultValue={editando?.description ?? undefined} como="textarea" rows={5} required maxLength={2000} placeholder="O que a pessoa vai fazer e o horário." />
          <Campo rotulo="Responsabilidades" name="responsabilidades" como="textarea" rows={3} maxLength={300} />
          <h3 className="mk-h">Requisitos</h3>
          <Campo rotulo="Requisitos" name="requisitos" como="textarea" rows={3} maxLength={300} />
          <Campo rotulo="Competências" name="skills" maxLength={200} />
          <Campo rotulo="Escolaridade" name="education" maxLength={100} />
          <Campo rotulo="Experiência exigida" name="experience" maxLength={100} />
          <Campo rotulo="Documentos exigidos" name="documentos" maxLength={150} />
          <h3 className="mk-h">Condições</h3>
          <Campo rotulo="Zona" name="zone" defaultValue={editando?.zone ?? undefined} required maxLength={60} placeholder="Ex.: Maputo, Alto Maé" />
          <Campo rotulo="Modalidade" name="modalidade" como="select"><option value="">Não indicar</option>{['Presencial','Remoto','Híbrido'].map((o) => <option key={o}>{o}</option>)}</Campo>
          <Campo rotulo="Tipo de trabalho" name="contract" defaultValue={editando?.contract ?? undefined} como="select">{CONTRATOS.map((c) => <option key={c}>{c}</option>)}</Campo>
          <Campo rotulo="Salário mínimo (MT)" name="salaryMin" defaultValue={editando?.salaryMin ?? undefined} type="number" inputMode="numeric" min="0" max="10000000" />
          <Campo rotulo="Salário máximo (MT)" name="salaryMax" defaultValue={editando?.salaryMax ?? undefined} type="number" inputMode="numeric" min="0" max="10000000" />
          <Campo rotulo="Benefícios" name="beneficios" maxLength={200} />
          <Campo rotulo="Número de vagas" name="openings" defaultValue={editando?.openings ?? undefined} type="number" inputMode="numeric" min="1" max="999" />
          <Campo rotulo="Candidaturas até" name="applyBy" type="date" defaultValue={editando?.applyBy ? String(editando.applyBy).slice(0, 10) : undefined} />
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar grátis'}</button>
          <button className="btn btn-ghost btn-block" value="rascunho" formNoValidate disabled={ocupado}>Guardar rascunho</button>
          <small className="sv-ajuda">Fica activa 30 dias. Há um limite de vagas activas ao mesmo tempo, maior com o Sokofy Pro.</small>
        </form>
      )}

      {aba === 'minhas' && (<>
        <Estado d={minhas.d} erro={minhas.erro} tentar={minhas.carregar} />
        {minhas.d && !minhas.d.jobs?.length && !minhas.d.sent?.length && <p className="mk-vazio">As vagas que publicar e as candidaturas que enviar aparecem aqui.</p>}
        {minhas.d?.jobs?.length > 0 && (() => {
          const todasC = minhas.d.jobs.flatMap((j) => j.applications.map((c) => [j.title, c.name, c.phone, c.status, String(c.createdAt || '').slice(0, 10)]));
          return (<>
            <Estatisticas itens={[['Vagas', minhas.d.jobs.filter((j) => j.status !== 'RASCUNHO').length], ['Activas', minhas.d.jobs.filter((j) => j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date()).length], ['Candidaturas', todasC.length]]} />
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
        {minhas.d?.jobs?.filter((j) => j.status === 'RASCUNHO').map((j) => (
          <article key={j.id} className="sv-card">
            <div className="sv-topo"><div><h2>{j.title}</h2><small>Rascunho</small></div><Etiqueta>Só você vê</Etiqueta></div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => { setEditando(j); setAba('publicar'); }}>Continuar</button>
            <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => retirar(j)}>Apagar rascunho</button>
          </article>
        ))}
        {minhas.d?.jobs?.filter((j) => j.status !== 'RASCUNHO').map((j) => {
          const activa = j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date();
          return (
            <article key={j.id} className="sv-card">
              <div className="sv-topo"><div><h2>{j.title}</h2><small>{j.views || 0} visitas · {j.applications.length} candidaturas{j.views ? ` · ${Math.min(100, Math.round((j.applications.length / j.views) * 100))}% candidataram-se` : ''}</small></div><Etiqueta tom={activa ? 'bom' : 'neutro'}>{activa ? 'Activa' : j.status === 'ACTIVA' ? 'Expirada' : j.status === 'PAUSADA' ? 'Pausada' : j.status === 'PREENCHIDA' ? 'Preenchida' : 'Retirada'}</Etiqueta></div>
              {activa && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <small>{new Date(j.featuredUntil) > new Date() ? `Em destaque até ${new Date(j.featuredUntil).toLocaleDateString('pt-MZ')}. Prolongar:` : 'Destacar no topo:'}</small>
                {Object.entries(vagas.d?.featurePrices || {}).map(([days, preco]) => <button key={days} type="button" className="btn btn-ghost btn-sm" onClick={() => pagar({
                  titulo: 'Vaga em destaque', detalhe: `${days} dias: ${j.title}`, preco, nota: 'Retirar a vaga não devolve o valor do destaque.',
                  enviar: (pedidoId) => request('POST', `/jobs/${j.id}/feature`, { body: { days: Number(days), pedidoId, preco }, tries: 1 }),
                  sucesso: 'A sua vaga está em destaque.', depois: recarregar,
                })}>{days} dias · {preco} MT</button>)}
              </div>}
              {j.applications.filter((c) => String(c.name || '').toLowerCase().includes(candidato.trim().toLowerCase()) && (!fase || c.status === fase)).map((c) => (
                <div key={c.id} className="sv-card">
                  <div className="sv-topo"><div><h3>{c.name}</h3><small>{c.phone}{c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString('pt-MZ')}` : ''}</small></div><a className="btn btn-ghost btn-sm" href={`tel:${c.phone}`}>Ligar</a></div>
                  <p>{c.message}</p>
                  {numeroWa(c.phone) && <a href={`https://wa.me/${numeroWa(c.phone)}`} target="_blank" rel="noopener noreferrer">Escrever no WhatsApp</a>}
                  {c.cvUrl && <VerCv c={c} />}
                  <Campo rotulo="Estado da candidatura" como="select" value={c.status} disabled={ocupado} onChange={(e) => correr(() => request('PATCH', `/jobs/applications/${c.id}`, { body: { status: e.target.value } }), 'Estado actualizado.')}>
                    {Object.entries(ESTADOS).filter(([k]) => k !== 'RETIRADA').map(([k, [t]]) => <option key={k} value={k} disabled={k === 'ENVIADA'}>{t}</option>)}
                  </Campo>
                  {c.status !== 'RECUSADA' && <Entrevista c={c} ocupado={ocupado} correr={correr} />}
                </div>
              ))}
              {(activa || j.status === 'PAUSADA') && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => correr(() => request('POST', `/jobs/${j.id}/pause`, { body: { paused: activa } }), activa ? 'Vaga pausada. O prazo continua a contar.' : 'Vaga retomada.')}>{activa ? 'Pausar vaga' : 'Retomar vaga'}</button>}
              {['ACTIVA', 'PAUSADA'].includes(j.status) && new Date(j.expiresAt) - Date.now() <= 7 * 864e5 && <button type="button" className="btn btn-primary btn-block" disabled={ocupado} onClick={() => correr(() => request('POST', `/jobs/${j.id}/renew`, { body: {} }), 'Vaga renovada por 30 dias.')}>Renovar por 30 dias</button>}
              {['ACTIVA', 'PAUSADA'].includes(j.status) && <EditarVaga j={j} />}
              {['ACTIVA', 'PAUSADA'].includes(j.status) && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={async () => { if (await perguntar(`Marcar "${j.title}" como preenchida? Deixa de receber candidaturas.`)) correr(() => request('POST', `/jobs/${j.id}/filled`, { body: {} }), 'Vaga fechada como preenchida.'); }}>Vaga preenchida</button>}
              {['ACTIVA', 'PAUSADA'].includes(j.status) && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => retirar(j)}>Retirar vaga</button>}
            </article>
          );
        })}
        {minhas.d?.sent?.map((s) => {
          const [t, tom] = ESTADOS[s.status] || [s.status, 'neutro'];
          return <article key={s.id} className="sv-card"><div className="sv-topo"><div><h3>{s.job.title}</h3><small>{s.job.company} · {s.createdAt ? `enviada a ${new Date(s.createdAt).toLocaleDateString('pt-MZ')}` : 'a sua candidatura'}</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div>
            {s.interviewAt && <p>Entrevista: <b>{new Date(s.interviewAt).toLocaleString('pt-MZ')}</b>{s.interviewNote ? ` · ${s.interviewNote}` : ''}</p>}
            {s.history?.length > 1 && <details><summary>Histórico</summary>{s.history.map((h) => <p key={h.at} className="mk-sub">{ESTADOS[h.status]?.[0] || h.status} · {new Date(h.at).toLocaleString('pt-MZ')}</p>)}</details>}
            {s.status !== 'RETIRADA' && <button type="button" className="mk-perigo" disabled={ocupado} onClick={async () => { if (await perguntar('Retirar a sua candidatura?', { perigo: true })) correr(() => request('DELETE', `/jobs/applications/${s.id}`), 'Candidatura retirada.'); }}>Retirar candidatura</button>}
          </article>;
        })}
      </>)}

      {folha}
    </Tela>
  );
}
