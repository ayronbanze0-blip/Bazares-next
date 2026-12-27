'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar, pedir } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { qrSvg } from '@/lib/qr';
import LeitorQr from '@/components/comercio/LeitorQr';

const card = { border: '1px solid #8884', borderRadius: 12, padding: 12, display: 'grid', gap: 8 };
const campo = { padding: 10, borderRadius: 8, border: '1px solid #8886', background: 'transparent', color: 'inherit', font: 'inherit', width: '100%' };
const CAMPOS = [['title', 'Nome do evento'], ['place', 'Local'], ['startsAt', 'Data e hora', 'datetime-local'], ['price', 'Preço em MT (0 = grátis)', 'number'], ['capacity', 'Lugares', 'number'], ['description', 'Descrição e regras']];
const data = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });

export default function Eventos() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('ver');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [porta, setPorta] = useState(null);
  const load = useCallback(() => request('GET', '/events').then((r) => setD(r.data)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const post = async (path, body, done) => {
    setBusy(true); setMsg('');
    let ok = false;
    try { const r = await request('POST', path, { body }); setMsg(typeof done === 'function' ? done(r) : done); ok = true; await load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
    return ok;
  };
  const comprar = async (e) => {
    const name = (await pedir('Nome no bilhete:', { valorInicial: user?.name || '', obrigatorio: true }))?.trim();
    if (name && await perguntar(e.price > 0 ? `Pagar ${e.price} MT da carteira?` : 'Reservar bilhete grátis?')) post(`/events/${e.id}/buy`, { name, pedidoId: String(Date.now()) }, 'Bilhete guardado em Meus bilhetes.');
  };
  const Botao = ({ children, ...p }) => <button type="button" className="btn btn-ghost btn-block" disabled={busy} {...p}>{children}</button>;

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }}>
      <h1>Sokofy Events</h1>
      <nav style={{ display: 'flex', gap: 8 }}>
        {[['ver', 'Eventos'], ['bilhetes', 'Meus bilhetes'], ['meus', 'Organizar']].map(([k, t]) => <Botao key={k} onClick={() => { setTab(k); setMsg(''); }}>{t}</Botao>)}
      </nav>
      <p role="status">{msg}</p>

      {tab === 'ver' && d?.events.map((e) => (
        <article key={e.id} style={card}>
          <strong>{e.title}</strong>
          <small>{data(e.startsAt)} · {e.place} · {e.price > 0 ? `${e.price} MT` : 'Grátis'} · {e.capacity - e.sold} lugares</small>
          <p style={{ whiteSpace: 'pre-wrap' }}>{e.description}</p>
          {e.status === 'APROVADO' && new Date(e.startsAt) > new Date() && <Botao onClick={() => comprar(e)}>Obter bilhete</Botao>}
          {user?.role === 'ADMIN' && (<>
            {e.status === 'APROVADO' && new Date(e.startsAt) < new Date() && <Botao onClick={() => post(`/events/${e.id}/settle`, {}, 'Repasse feito.')}>Pagar ao organizador</Botao>}
            <Botao onClick={async () => await perguntar('Cancelar e reembolsar todos?') && post(`/events/${e.id}/cancel`, {}, 'Cancelado.')}>Cancelar evento</Botao>
          </>)}
        </article>
      ))}

      {tab === 'bilhetes' && d?.tickets.map((t) => (
        <article key={t.id} style={card}>
          <strong>{t.event.title}</strong>
          <small>{data(t.event.startsAt)} · {t.event.place} · {t.name}{t.usedAt ? ' · Usado' : ''}</small>
          <div style={{ background: '#fff', padding: 12, maxWidth: 240 }} dangerouslySetInnerHTML={{ __html: qrSvg(t.code) }} />
          <small>Código: {t.code}</small>
        </article>
      ))}

      {tab === 'meus' && d && (<>
        <form style={card} onSubmit={async (ev) => { ev.preventDefault(); const el = ev.currentTarget; const v = Object.fromEntries(new FormData(el)); if (await post('/events', { ...v, startsAt: new Date(v.startsAt).toISOString() }, 'Evento publicado. Já podes vender bilhetes.')) el.reset(); }}>
          {CAMPOS.map(([n, t, type]) => <label key={n}>{t}{n === 'description' ? <textarea name={n} required rows={4} style={campo} /> : <input name={n} type={type || 'text'} min={type === 'number' ? 0 : undefined} required style={campo} />}</label>)}
          <small>Comissão: {d.feePct}% por bilhete vendido, descontada no pagamento depois do evento.</small>
          <button className="btn btn-primary btn-block" disabled={busy}>Publicar evento</button>
        </form>
        {d.mine.map((e) => (
          <article key={e.id} style={card}>
            <strong>{e.title}</strong>
            <small>{e.status.toLowerCase()} · {e.sold}/{e.capacity} vendidos</small>
            {e.status === 'APROVADO' && <Botao onClick={() => setPorta(e.id)}>Ler bilhetes na porta</Botao>}
            {e.status === 'APROVADO' && <Botao onClick={async () => { const code = (await pedir('Código do bilhete:'))?.trim().toLowerCase(); if (code) post(`/events/${e.id}/checkin`, { code }, (r) => `Entrada válida: ${r.data.name}`); }}>Escrever o código</Botao>}
            {['PENDENTE', 'APROVADO'].includes(e.status) && <Botao onClick={async () => await perguntar('Cancelar e reembolsar todos?') && post(`/events/${e.id}/cancel`, {}, 'Cancelado.')}>Cancelar evento</Botao>}
          </article>
        ))}
      </>)}
      {porta && <LeitorQr fechar={() => setPorta(null)} aoLer={(code) => { setPorta(null); if (code) post(`/events/${porta}/checkin`, { code }, (r) => `Entrada válida: ${r.data.name}`); }} />}
    </main>
  );
}
