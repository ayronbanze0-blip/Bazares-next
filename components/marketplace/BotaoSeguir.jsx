'use client';
import { tocar } from '@/lib/sfx';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';

// feedFollowBtnHtml + feedToggleFollow do vanilla: botão pílula Seguir / A seguir (POST /bazars/:id/follow é um toggle).
export default function BotaoSeguir({ bazarId, seguindo = false }) {
  const { logado } = useSession();
  const router = useRouter();
  const [on, setOn] = useState(!!seguindo), [ocupado, setOcupado] = useState(false), [pop, setPop] = useState(0);
  async function alternar(e) {
    e.preventDefault(); e.stopPropagation();
    if (!logado) { router.push('/entrar'); return; }
    setOcupado(true);
    try { const r = await request('POST', `/bazars/${encodeURIComponent(bazarId)}/follow`, { body: {} }); setOn(!!r?.data?.following); if (r?.data?.following) tocar('follow'); setPop((n) => n + 1); }
    catch (err) { avisar(err?.message || 'Não foi possível seguir.', 'err'); }
    setOcupado(false);
  }
  return (
    <button type="button" key={pop} className={`btn ${on ? 'btn-follow-on' : 'btn-follow-off'} btn-xs${pop ? ' icon-pop' : ''}`} id={`ff-${bazarId}`} disabled={ocupado} onClick={alternar} style={{ borderRadius: 'var(--pill)', padding: '5px 14px' }}>
      {ocupado ? <span className="spinner-inline" /> : on ? 'A seguir' : 'Seguir'}
    </button>
  );
}
