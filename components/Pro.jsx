'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';

export default function Pro() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => request('GET', '/pro/me').then((r) => setS(r.data)).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const assinar = async () => {
    if (!await perguntar(`Pagar ${s.price} MT da carteira por 30 dias de Sokofy Pro?`)) return;
    setBusy(true); setMsg('');
    try { await request('POST', '/pro/subscribe', { body: {} }); setMsg('Sokofy Pro activo.'); await load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }}>
      <h1>Sokofy Pro</h1>
      <p>Mais visibilidade e mais funcionalidades:</p>
      <ul><li>4 promoções de produto de 1 dia, grátis, em cada 30 dias</li><li>Até 20 vagas activas (em vez de 5)</li></ul>
      <p role="status">{msg}</p>
      {s && (<>
        {s.active && <p>Activo até {new Date(s.proUntil).toLocaleDateString('pt-MZ')}. Promoções grátis disponíveis: {s.freeLeft}.</p>}
        <button type="button" className="btn btn-primary btn-block" onClick={assinar} disabled={busy}>{s.active ? 'Renovar' : 'Assinar'}: {s.price} MT / 30 dias</button>
      </>)}
    </main>
  );
}
