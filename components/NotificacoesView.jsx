'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { destino, grupo, lida } from '@/lib/notificacoes';
import { timeAgo } from '@/lib/format';
import { useTempoReal } from '@/lib/realtime';

export default function NotificacoesView() {
  const router = useRouter();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const carregar = useCallback(async () => {
    try { setLista((await request('GET', '/notifications', { params: { limit: 100 }, offline: true }))?.data?.notifications || []); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar as notificações.'); setLista([]); }
  }, []);
  // Tempo real: evento 'notification' por WebSocket (se NEXT_PUBLIC_WS_URL existir) actualiza logo; sem socket, polling de 30 s com o separador visível.
  const { ligado } = useTempoReal((ev) => { if (ev.type === 'notification') carregar(); });
  useEffect(() => { carregar(); const t = setInterval(() => { if (!document.hidden) carregar(); }, ligado ? 120000 : 30000); return () => clearInterval(t); }, [carregar, ligado]);

  async function abrir(n) {
    const d = destino(n);
    if (!lida(n)) { setLista((l) => l.map((x) => (x.id === n.id ? { ...x, read: true, isRead: true } : x))); try { await request('PATCH', `/notifications/${encodeURIComponent(n.id)}/read`); } catch {} }
    if (d) router.push(d);
  }
  async function apagar(n) { setLista((l) => l.filter((x) => x.id !== n.id)); try { await request('DELETE', `/notifications/${encodeURIComponent(n.id)}`); } catch { carregar(); } }
  async function todas() { setLista((l) => l.map((x) => ({ ...x, read: true, isRead: true }))); try { await request('PATCH', '/notifications/read-all'); } catch { carregar(); } }

  if (lista === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const novas = lista.filter((n) => !lida(n)).length;
  const grupos = [];
  lista.forEach((n) => { const g = grupo(n.createdAt); let o = grupos.find((x) => x.g === g); if (!o) grupos.push((o = { g, l: [] })); o.l.push(n); });
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {novas > 0 && <button className="btn btn-outline" type="button" onClick={todas} style={{ marginBottom: 12 }}>Marcar todas como lidas ({novas})</button>}
      {!lista.length ? <div className="nx-empty"><h3>Sem notificações</h3><p>Quando houver novidades, aparecem aqui.</p></div> : grupos.map(({ g, l }) => (
        <section key={g}>
          <h2 className="nx-sec" style={{ fontSize: 14, opacity: 0.7 }}>{g}</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {l.map((n) => {
              const d = destino(n);
              return (
                <div key={n.id} className="nx-loja" style={{ justifyContent: 'space-between', borderColor: lida(n) ? undefined : 'var(--b-500,#00B4FF)' }}>
                  <div role={d ? 'link' : undefined} tabIndex={d ? 0 : undefined} style={{ minWidth: 0, flex: 1, cursor: d ? 'pointer' : 'default' }} onClick={() => abrir(n)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(n); } }}>
                    <div style={{ fontWeight: lida(n) ? 500 : 700, overflowWrap: 'anywhere' }}>{n.title}</div>
                    <div style={{ overflowWrap: 'anywhere' }}>{n.message}</div>
                    <div className="u-caption">{timeAgo(n.createdAt)}</div>
                  </div>
                  <button type="button" className="btn btn-outline" onClick={() => apagar(n)} aria-label={`Apagar notificação: ${n.title}`}>✕</button>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
