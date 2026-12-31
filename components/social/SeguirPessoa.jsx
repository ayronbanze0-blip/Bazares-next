'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';

// Seguir uma pessoa: GET|POST|DELETE /users/:id/follow.
export default function SeguirPessoa({ userId, className = 'btn-xs', aoMudar }) {
  const { logado, user } = useSession();
  const [seg, setSeg] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    let vivo = true;
    request('GET', `/users/${encodeURIComponent(userId)}/follow`).then((r) => { if (!vivo) return; setSeg(!!r?.data?.following); aoMudar?.(r?.data?.followers); }).catch(() => {});
    return () => { vivo = false; };
  }, [userId, logado]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!userId || user?.id === userId || seg === null) return null;
  async function alternar(e) {
    e.stopPropagation();
    if (!logado) { window.location.assign(`/entrar?next=${encodeURIComponent(window.location.pathname)}`); return; }
    setBusy(true);
    try { const r = await request(seg ? 'DELETE' : 'POST', `/users/${encodeURIComponent(userId)}/follow`, seg ? undefined : { body: {} }); setSeg(!!r?.data?.following); aoMudar?.(r?.data?.followers); }
    catch (er) { avisar(er?.message || 'Não foi possível.', 'err'); }
    setBusy(false);
  }
  return <button type="button" className={`btn ${seg ? 'btn-follow-on' : 'btn-follow-off'} ${className}`} aria-pressed={seg} disabled={busy} onClick={alternar}>{seg ? 'A seguir' : 'Seguir'}</button>;
}
