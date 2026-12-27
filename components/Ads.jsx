'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';

const card = { border: '1px solid #8884', borderRadius: 12, padding: 12, display: 'grid', gap: 8 };
const campo = { padding: 10, borderRadius: 8, border: '1px solid #8886', background: 'transparent', color: 'inherit', font: 'inherit', width: '100%' };
const CAMPOS = [['title', 'Título'], ['text', 'Texto'], ['link', 'Link de destino (https)'], ['imageUrl', 'Link da imagem (opcional)']];

export default function Ads() {
  const [d, setD] = useState(null);
  const [days, setDays] = useState(3);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => request('GET', '/ads').then((r) => setD(r.data)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const post = async (path, body, done) => {
    setBusy(true); setMsg('');
    let ok = false;
    try { await request('POST', path, { body }); setMsg(done); ok = true; await load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
    return ok;
  };
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }}>
      <h1>Sokofy Ads</h1>
      <p role="status">{msg}</p>
      {d && (
        <form style={card} onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget; if (!await perguntar(`Pagar ${days * d.pricePerDay} MT da carteira?`)) return; if (await post('/ads', { ...Object.fromEntries(new FormData(el)), days, pedidoId: String(Date.now()) }, 'Campanha enviada para aprovação.')) el.reset(); }}>
          {CAMPOS.map(([n, t]) => <label key={n}>{t}<input name={n} required={n !== 'imageUrl'} style={campo} /></label>)}
          <label>Dias<input type="number" min="1" max="30" value={days} onChange={(e) => setDays(Number(e.target.value))} style={campo} /></label>
          <small>Se for rejeitada, o valor volta à carteira.</small>
          <button className="btn btn-primary btn-block" disabled={busy}>Pagar {days * d.pricePerDay} MT</button>
        </form>
      )}
      {d?.pending.map((c) => (
        <article key={c.id} style={card}>
          <strong>Por aprovar: {c.title}</strong>
          <span>{c.text}</span>
          <a href={c.link} target="_blank" rel="noopener noreferrer">{c.link}</a>
          {c.imageUrl && <img src={c.imageUrl} alt="" style={{ maxWidth: '100%' }} />}
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => post(`/ads/${c.id}/review`, { approve: true }, 'Aprovada.')}>Aprovar</button>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => post(`/ads/${c.id}/review`, { approve: false }, 'Rejeitada e reembolsada.')}>Rejeitar</button>
        </article>
      ))}
      {d?.mine.map((c) => (
        <article key={c.id} style={card}>
          <strong>{c.title}</strong>
          <small>{c.status === 'APROVADA' && new Date(c.endsAt) < new Date() ? 'terminada' : c.status.toLowerCase()} · {c.views} impressões · {c.clicks} cliques · {c.paid} MT</small>
        </article>
      ))}
    </main>
  );
}
