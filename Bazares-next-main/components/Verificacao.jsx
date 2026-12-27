'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';

export default function Verificacao() {
  const { user } = useSession();
  const [s, setS] = useState(null);
  const [lista, setLista] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const admin = user?.role === 'ADMIN';
  const load = async () => {
    try {
      setS((await request('GET', '/verification/me')).data);
      if (admin) setLista((await request('GET', '/verification/pending')).data.users);
    } catch (e) { setMsg(e.message); }
  };
  useEffect(() => { load(); }, [admin]);
  const enviar = async (path, body, done) => {
    setBusy(true); setMsg('');
    try { await request('POST', path, { body }); setMsg(done); await load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }}>
      <h1>Verificação de conta</h1>
      <p role="status">{msg}</p>
      {s && (s.verified ? <p>A tua conta está verificada.</p> : s.pending ? <p>Pedido em análise.</p> : (<>
        <p>A taxa paga a análise e não garante aprovação. Não é devolvida se o pedido for recusado.</p>
        <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={async () => await perguntar(`Pagar ${s.price} MT da carteira?`) && enviar('/verification', {}, 'Pedido enviado.')}>Pedir verificação: {s.price} MT</button>
      </>))}
      {admin && lista.map((u) => (
        <div key={u.id} style={{ display: 'grid', gap: 8 }}>
          <span>{u.name} · {u.email}</span>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => enviar(`/verification/${u.id}`, { approve: true }, 'Aprovado.')}>Aprovar</button>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => enviar(`/verification/${u.id}`, { approve: false }, 'Recusado.')}>Recusar</button>
        </div>
      ))}
    </main>
  );
}
