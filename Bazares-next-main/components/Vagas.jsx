'use client';
import { partilharLigacao } from '@/lib/partilhar';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { uuid } from '@/lib/dinheiro';
import { useAbrirItem } from '@/lib/abrir-item';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import Camada from '@/components/ui/Camada';
import { Pagina, Abas, Estado, Vazio, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

const CONTRATOS = ['Tempo inteiro', 'Meio período', 'Temporário', 'Estágio', 'Biscate'];
const ESTADOS = { ENVIADA: ['Enviada', 'neutro'], VISTA: ['Vista', 'neutro'], PRE_SELECIONADA: ['Pré-selecionado', 'aviso'], ACEITE: ['Aceite', 'bom'], RECUSADA: ['Recusada', 'mau'] };
const dados = (el) => Object.fromEntries(new FormData(el));

export default function Vagas() {
  const { user } = useSession();
  const [pagar, folha] = usePagamento();
  const vagas = useDados('/jobs'), minhas = useDados('/jobs/mine');
  const recarregar = () => Promise.all([vagas.carregar(), minhas.carregar()]);
  const { ocupado, msg, correr, limpar } = useAccao(recarregar);
  const [aba, setAba] = useState('ver');
  useEffect(() => { const a = new URLSearchParams(location.search).get('aba'); if (a) setAba(a); }, []);
  const [q, setQ] = useState(''), [tipo, setTipo] = useState('');
  // Vagas guardadas ficam só neste dispositivo.
  const [guardadas, setGuardadas] = useState([]), [soGuardadas, setSoGuardadas] = useState(false);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem('sk_vagas_guardadas') || '[]'); if (Array.isArray(v)) setGuardadas(v); } catch {} }, []);
  const guardar = (id) => setGuardadas((v) => { const n = v.includes(id) ? v.filter((x) => x !== id) : [...v, id]; try { localStorage.setItem('sk_vagas_guardadas', JSON.stringify(n)); } catch {} return n; });
  const [alvo, setAlvo] = useState(null);
  const [feitas, setFeitas] = useState([]);
  const [pedidoId, setPedidoId] = useState(uuid);

  useAbrirItem(vagas.d?.jobs, setAlvo);
  const todas = vagas.d?.jobs || [];
  const busca = q.trim().toLowerCase();
  const lista = todas.filter((j) => !soGuardadas || guardadas.includes(j.id)).filter((j) => !tipo || j.contract === tipo).filter((j) => !busca || `${j.title} ${j.company} ${j.zone}`.toLowerCase().includes(busca));
  const retirar = async (j) => { if (await perguntar(`Retirar a vaga "${j.title}"?`, { perigo: true })) correr(() => request('DELETE', `/jobs/${j.id}`), 'Vaga retirada.'); };

  const publicar = async (e) => {
    e.preventDefault(); const el = e.currentTarget;
    if (await correr(() => request('POST', '/jobs', { body: { ...dados(el), pedidoId } }), 'Vaga publicada. Fica visível por 30 dias.')) { el.reset(); setPedidoId(uuid()); setAba('minhas'); }
  };
  const candidatar = async (e) => {
    e.preventDefault(); const v = dados(e.currentTarget), j = alvo;
    if (await correr(() => request('POST', `/jobs/${j.id}/apply`, { body: v }), 'Candidatura enviada. Acompanhe o estado em "As minhas".')) { setFeitas((f) => [...f, j.id]); setAlvo(null); }
  };

  return (
    <Pagina icone="users" titulo="Encontre trabalho ou contrate" frase="Publicar uma vaga e candidatar-se é grátis." preco="Grátis">
      <Abas opcoes={[['ver', 'Vagas'], ['publicar', 'Publicar'], ['minhas', 'As minhas']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      {!alvo && <Mensagem m={msg} />}

      {aba === 'ver' && (<>
        <Estado d={vagas.d} erro={vagas.erro} tentar={vagas.carregar} />
        {todas.length > 3 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar por cargo, empresa ou zona" aria-label="Procurar vagas" />}
        {todas.length > 0 && <Campo rotulo="Tipo de trabalho" como="select" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos</option>{CONTRATOS.map((c) => <option key={c}>{c}</option>)}</Campo>}
        {todas.length > 0 && <button type="button" className="btn btn-ghost btn-sm" aria-pressed={soGuardadas} onClick={() => setSoGuardadas((x) => !x)}>{soGuardadas ? 'Ver todas as vagas' : 'Ver vagas guardadas'}</button>}
        {vagas.d && !todas.length && <Vazio icone="users" titulo="Ainda não há vagas" texto="Seja o primeiro a publicar."><button type="button" className="btn btn-primary" onClick={() => setAba('publicar')}>Publicar vaga</button></Vazio>}
        {todas.length > 0 && !lista.length && <Vazio icone="search" titulo="Nada encontrado" texto="Tente outra palavra ou outro tipo." />}
        {lista.map((j) => (
          <article key={j.id} className="sv-card">
            <div className="sv-topo"><div><h2>{j.title}</h2><small>{j.company}</small></div>{j.featured && <Etiqueta tom="aviso">Em destaque</Etiqueta>}</div>
            <div className="sv-tags"><Etiqueta><Icone n="pin" s={12} w={2} /> {j.zone}</Etiqueta><Etiqueta>{j.contract}</Etiqueta></div>
            <p>{j.description}</p>
            <div style={{ display: 'flex', gap: 8 }}><button type="button" className="btn btn-ghost btn-sm" aria-pressed={guardadas.includes(j.id)} onClick={() => guardar(j.id)}>{guardadas.includes(j.id) ? 'Guardada' : 'Guardar'}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => partilharLigacao(j.title, `/vagas?abrir=${j.id}`)}>Partilhar</button></div>
            {feitas.includes(j.id) ? <Etiqueta tom="bom">Candidatura enviada</Etiqueta>
              : <button type="button" className="btn btn-primary btn-block" onClick={() => { limpar(); setAlvo(j); }}>Candidatar-me</button>}
            {user?.role === 'ADMIN' && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => retirar(j)}>Retirar (admin)</button>}
          </article>
        ))}
      </>)}

      {aba === 'publicar' && (
        <form className="sv-card" onSubmit={publicar}>
          <Campo rotulo="Cargo" name="title" required maxLength={100} placeholder="Ex.: Vendedor de balcão" />
          <Campo rotulo="Empresa ou loja" name="company" required maxLength={80} />
          <Campo rotulo="Zona" name="zone" required maxLength={60} placeholder="Ex.: Maputo, Alto Maé" />
          <Campo rotulo="Tipo de trabalho" name="contract" como="select">{CONTRATOS.map((c) => <option key={c}>{c}</option>)}</Campo>
          <Campo rotulo="Descrição" name="description" como="textarea" rows={5} required maxLength={2000} placeholder="O que a pessoa vai fazer, horário, requisitos e pagamento." />
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar grátis'}</button>
          <small className="sv-ajuda">Fica activa 30 dias. Até 5 vagas ao mesmo tempo, ou 20 com o Sokofy Pro.</small>
        </form>
      )}

      {aba === 'minhas' && (<>
        <Estado d={minhas.d} erro={minhas.erro} tentar={minhas.carregar} />
        {minhas.d && !minhas.d.jobs?.length && !minhas.d.sent?.length && <Vazio icone="users" titulo="Ainda não tem nada aqui" texto="As vagas que publicar e as candidaturas que enviar aparecem aqui." />}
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
              {j.applications.map((c) => (
                <div key={c.id} className="sv-card">
                  <div className="sv-topo"><div><h3>{c.name}</h3><small>{c.phone}</small></div><a className="btn btn-ghost btn-sm" href={`tel:${c.phone}`}>Ligar</a></div>
                  <p>{c.message}</p>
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
          return <article key={s.id} className="sv-card"><div className="sv-topo"><div><h3>{s.job.title}</h3><small>{s.job.company} · a sua candidatura</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div></article>;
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
    </Pagina>
  );
}
