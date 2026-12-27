'use client';
import { partilharLigacao } from '@/lib/partilhar';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar, pedir } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { qrSvg } from '@/lib/qr';
import { useAbrirItem } from '@/lib/abrir-item';
import LeitorQr from '@/components/comercio/LeitorQr';
import Icone from '@/components/Icone';
import { Pagina, Abas, Estado, Vazio, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

const hora = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });
const Dia = ({ d }) => <span className="sv-data"><b>{new Date(d).getDate()}</b><span>{new Date(d).toLocaleDateString('pt-MZ', { month: 'short' }).replace('.', '')}</span></span>;
const ESTADO = { APROVADO: ['À venda', 'bom'], PENDENTE: ['Em análise', 'aviso'], CANCELADO: ['Cancelado', 'mau'], LIQUIDADO: ['Pago a si', 'neutro'] };

export default function Eventos() {
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/events');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const [pagar, folha] = usePagamento();
  const [aba, setAba] = useState('ver');
  const [busca, setBusca] = useState(''), [tipo, setTipo] = useState('');
  useEffect(() => { const a = new URLSearchParams(location.search).get('aba'); if (a) setAba(a); }, []);
  const [porta, setPorta] = useState(null);
  const [preco, setPreco] = useState('');
  const admin = user?.role === 'ADMIN';
  const agora = new Date();

  const comprar = (e) => pagar({
    titulo: e.title, detalhe: `${hora(e.startsAt)} · ${e.place}`, preco: e.price, campo: { rotulo: 'Nome no bilhete', valor: user?.name || '' },
    enviar: (pedidoId, name) => request('POST', `/events/${e.id}/buy`, { body: { name, pedidoId } }),
    sucesso: 'O bilhete está em "Meus bilhetes".', depois: () => { carregar(); setAba('bilhetes'); },
  });
  useAbrirItem(d?.events, (e) => { if (e.status === 'APROVADO' && new Date(e.startsAt) > agora && e.sold < e.capacity) comprar(e); });
  const entrada = (id, code) => correr(() => request('POST', `/events/${id}/checkin`, { body: { code } }), (r) => `Entrada válida: ${r?.data?.name || ''}`);
  const escrever = async (id) => { const code = (await pedir('Código do bilhete:'))?.trim().toLowerCase(); if (code) entrada(id, code); };
  const cancelar = async (e) => { if (await perguntar(`Cancelar "${e.title}" e reembolsar todos?`)) correr(() => request('POST', `/events/${e.id}/cancel`, { body: {} }), 'Evento cancelado e bilhetes reembolsados.'); };
  const liquidar = async (e) => { if (await perguntar(`Pagar ao organizador de "${e.title}"?`)) correr(() => request('POST', `/events/${e.id}/settle`, { body: {} }), 'Repasse feito.'); };
  const publicar = async (ev) => {
    ev.preventDefault(); const el = ev.currentTarget, v = Object.fromEntries(new FormData(el));
    if (await correr(() => request('POST', '/events', { body: { ...v, startsAt: new Date(v.startsAt).toISOString() } }), 'Evento publicado. Já pode vender bilhetes.')) { el.reset(); setPreco(''); }
  };
  const recebe = Number(preco) > 0 && d ? Math.round(Number(preco) * (100 - d.feePct)) / 100 : 0;

  const passa = (e) => `${e.title} ${e.place}`.toLowerCase().includes(busca.trim().toLowerCase()) && (!tipo || (tipo === 'pago') === e.price > 0);
  return (
    <Pagina icone="clock" titulo="Soko Events" frase="Participe dos melhores eventos.">
      <Abas opcoes={[['ver', 'Eventos'], ['bilhetes', 'Meus bilhetes'], ['meus', 'Organizar']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'ver' && d.events?.length > 0 && <>
        <Campo rotulo="Procurar por nome ou local" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Campo rotulo="Entrada" como="select" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos</option><option value="gratis">Grátis</option><option value="pago">Pagos</option></Campo>
        {!d.events.some(passa) && <Vazio icone="search" titulo="Nenhum evento encontrado" texto="Mude a pesquisa ou o filtro." />}
      </>}

      {d && aba === 'ver' && (d.events?.length ? d.events.filter(passa).map((e) => {
        const lugares = e.capacity - e.sold, aberto = e.status === 'APROVADO' && new Date(e.startsAt) > agora;
        return (
          <article key={e.id} className="sv-card">
            <h2>{e.title}</h2>
            <span className="sv-info"><Icone n="clock" s={16} /> {new Date(e.startsAt).toLocaleDateString('pt-MZ')}, {hora(e.startsAt)}</span>
            <span className="sv-info"><Icone n="store" s={16} /> {e.place}</span>
            <span className={`sv-tag${e.price > 0 ? '' : ' sv-tag--bom'}`}>{e.price > 0 ? mt(e.price) : 'Gratuito'}</span>
            <p>{e.description}</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => partilharLigacao(e.title, `/eventos?abrir=${e.id}`)}>Partilhar</button>
            {aberto && (lugares > 0
              ? <button type="button" className="btn btn-primary btn-block" onClick={() => comprar(e)}>{e.price > 0 ? 'Comprar bilhete' : 'Reservar bilhete'}</button>
              : <Etiqueta tom="mau">Esgotado</Etiqueta>)}
            {aberto && e.sold > 0 && lugares > 0 && lugares <= 20 && <small className="sv-meta">Só restam {lugares} lugares.</small>}
            {admin && (<div className="sv-botoes">
              {e.status === 'APROVADO' && new Date(e.startsAt) < agora && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => liquidar(e)}>Pagar ao organizador</button>}
              <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => cancelar(e)}>Cancelar (admin)</button>
            </div>)}
          </article>
        );
      }) : <Vazio icone="clock" titulo="Sem eventos por agora" texto="Vai organizar um? Publique-o em poucos minutos."><button type="button" className="btn btn-primary" onClick={() => setAba('meus')}>Organizar evento</button></Vazio>)}

      {d && aba === 'bilhetes' && (d.tickets?.length ? d.tickets.map((t) => (
        <article key={t.id} className="sv-card">
          <div className="sv-topo"><Dia d={t.event.startsAt} /><div><h2>{t.event.title}</h2><small>{hora(t.event.startsAt)} · {t.event.place}</small><small>{t.name}</small></div>{t.usedAt && <Etiqueta>Usado</Etiqueta>}</div>
          {!t.usedAt && <><div className="sv-qr" dangerouslySetInnerHTML={{ __html: qrSvg(t.code) }} /><span className="sv-codigo">{t.code}</span><small className="sv-meta">Mostre este código na entrada.</small></>}
        </article>
      )) : <Vazio icone="clock" titulo="Ainda não tem bilhetes"><button type="button" className="btn btn-primary" onClick={() => setAba('ver')}>Ver eventos</button></Vazio>)}

      {d && aba === 'meus' && (<>
        <form className="sv-card" onSubmit={publicar}>
          <h2>Novo evento</h2>
          <Campo rotulo="Nome do evento" name="title" required maxLength={100} />
          <Campo rotulo="Local" name="place" required maxLength={120} />
          <Campo rotulo="Data e hora" name="startsAt" type="datetime-local" required />
          <Campo rotulo="Preço do bilhete em MT (0 = grátis)" name="price" type="number" inputMode="decimal" min="0" max="100000" step="0.01" required value={preco} onChange={(e) => setPreco(e.target.value)} ajuda={recebe ? `Recebe ${mt(recebe)} por bilhete (comissão ${d.feePct}%), depois do evento.` : `Comissão de ${d.feePct}% nos bilhetes pagos.`} />
          <Campo rotulo="Lugares" name="capacity" type="number" inputMode="numeric" min="1" max="5000" required />
          <Campo rotulo="Descrição e regras" name="description" como="textarea" rows={4} required maxLength={2000} />
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar evento'}</button>
        </form>
        {d.mine?.map((e) => {
          const [t, tom] = ESTADO[e.status] || [e.status, 'neutro'];
          return (
            <article key={e.id} className="sv-card">
              <div className="sv-topo"><Dia d={e.startsAt} /><div><h2>{e.title}</h2><small>{e.sold} de {e.capacity} vendidos</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div>
              {e.status === 'APROVADO' && (<div className="sv-botoes">
                <button type="button" className="btn btn-primary" onClick={() => setPorta(e.id)}><Icone n="search" s={15} w={2} /> Ler bilhetes</button>
                <button type="button" className="btn btn-ghost" onClick={() => escrever(e.id)}>Escrever código</button>
              </div>)}
              {['PENDENTE', 'APROVADO'].includes(e.status) && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => cancelar(e)}>Cancelar evento</button>}
            </article>
          );
        })}
      </>)}
      {porta && <LeitorQr fechar={() => setPorta(null)} aoLer={(code) => { setPorta(null); if (code) entrada(porta, code); }} />}
      {folha}
    </Pagina>
  );
}
