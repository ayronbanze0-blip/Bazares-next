'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';

const S = { wrap: { maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }, card: { border: '1px solid #8884', borderRadius: 12, padding: 12, display: 'grid', gap: 8 }, in: { padding: 10, borderRadius: 8, border: '1px solid #8886', background: 'transparent', color: 'inherit', font: 'inherit', width: '100%' }, bt: { padding: 10, borderRadius: 8, border: '1px solid #8886', background: 'transparent', color: 'inherit', font: 'inherit' } };
const VAGA = [['company', 'Empresa'], ['title', 'Cargo'], ['zone', 'Zona'], ['contract', 'Tipo de contrato'], ['description', 'Descrição']];
const CAND = [['name', 'Nome'], ['phone', 'Telefone'], ['message', 'Porquê tu?'], ['cvUrl', 'Link do CV (opcional)']];

function Form({ campos, onSend, label, children }) {
  const [busy, setBusy] = useState(false);
  return (
    <form style={S.card} onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget; setBusy(true); await onSend(Object.fromEntries(new FormData(el)), el); setBusy(false); }}>
      {campos.map(([n, t]) => n === 'description' || n === 'message'
        ? <textarea key={n} name={n} placeholder={t} aria-label={t} required rows={4} style={S.in} />
        : <input key={n} name={n} placeholder={t} aria-label={t} required={n !== 'cvUrl'} style={S.in} />)}
      {children}
      <button style={S.bt} disabled={busy}>{busy ? 'A enviar…' : label}</button>
    </form>
  );
}

export default function Vagas() {
  const [tab, setTab] = useState('ver');
  const [d, setD] = useState(null);
  const [mine, setMine] = useState(null);
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState(null);
  const [pedidoId, setPedidoId] = useState(() => String(Date.now()));

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([request('GET', '/jobs'), request('GET', '/jobs/mine')]);
      setD(a.data); setMine(b.data);
    } catch (e) { setMsg(e.message || 'Erro ao carregar.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, done) => {
    setMsg('');
    try { await fn(); setMsg(done); await load(); return true; }
    catch (e) { setMsg(e.message || 'Algo falhou.'); return false; }
  };

  return (
    <main style={S.wrap}>
      <h1>Sokofy Jobs</h1>
      <nav style={{ display: 'flex', gap: 8 }}>
        {[['ver', 'Vagas'], ['publicar', 'Publicar'], ['minhas', 'As minhas']].map(([k, t]) => <button key={k} style={{ ...S.bt, flex: 1, fontWeight: tab === k ? 700 : 400 }} onClick={() => { setTab(k); setMsg(''); }}>{t}</button>)}
      </nav>
      <p role="status">{msg}</p>
      {!d && !msg && <p>A carregar…</p>}

      {tab === 'ver' && d && (d.jobs.length === 0 ? <p>Ainda não há vagas.</p> : d.jobs.map((j) => (
        <article key={j.id} style={S.card}>
          <strong>{j.title}</strong>
          <small>{j.company} · {j.zone} · {j.contract}</small>
          <p style={{ whiteSpace: 'pre-wrap' }}>{j.description}</p>
          {open === j.id
            ? <Form campos={CAND} label="Enviar candidatura" onSend={async (v) => { if (await act(() => request('POST', `/jobs/${j.id}/apply`, { body: v }), 'Candidatura enviada.')) setOpen(null); }} />
            : <button style={S.bt} onClick={() => setOpen(j.id)}>Candidatar-me (grátis)</button>}
        </article>
      )))}

      {tab === 'publicar' && d && (
        <Form campos={VAGA} label="Publicar grátis" onSend={async (v, el) => { if (await act(() => request('POST', '/jobs', { body: { ...v, pedidoId } }), 'Vaga publicada.')) { el.reset(); setPedidoId(String(Date.now())); } }}>
          <small>Grátis. Fica activa 30 dias.</small>
        </Form>
      )}

      {tab === 'minhas' && mine && (<>
        {mine.jobs.map((j) => (
          <article key={j.id} style={S.card}>
            <strong>{j.title}</strong>
            <small>{j.status === 'ACTIVA' ? (new Date(j.expiresAt) > new Date() ? 'Activa' : 'Expirada') : 'Retirada'} · {j.applications.length} candidaturas</small>
            {j.applications.map((c) => (
              <div key={c.id} style={S.card}>
                <span>{c.name} · <a href={`tel:${c.phone}`}>{c.phone}</a></span>
                <p>{c.message}</p>
                {c.cvUrl && <a href={c.cvUrl} target="_blank" rel="noopener noreferrer">Ver CV</a>}
                <select style={S.in} value={c.status} onChange={(e) => act(() => request('PATCH', `/jobs/applications/${c.id}`, { body: { status: e.target.value } }), 'Estado actualizado.')}>
                  <option value="ENVIADA" disabled>Enviada</option><option value="VISTA">Vista</option><option value="PRE_SELECIONADA">Pré-selecionada</option><option value="ACEITE">Aceite</option><option value="RECUSADA">Recusada</option>
                </select>
              </div>
            ))}
            {j.status === 'ACTIVA' && <button style={S.bt} onClick={() => act(() => request('DELETE', `/jobs/${j.id}`), 'Vaga retirada.')}>Retirar vaga</button>}
          </article>
        ))}
        {mine.sent.map((s) => <p key={s.id} style={S.card}>{s.job.title} ({s.job.company}): {s.status.replace('_', '-').toLowerCase()}</p>)}
      </>)}
    </main>
  );
}
