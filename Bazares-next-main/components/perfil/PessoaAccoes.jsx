'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import AccoesUtilizador from '@/components/social/AccoesUtilizador';

// Amizade e mensagem: precisam de sessão. Para o próprio utilizador mostra "Editar perfil".
export default function PessoaAccoes({ userId }) {
  const { pronto, logado, user } = useSession();
  const [rel, setRel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const meu = user?.id === userId;

  useEffect(() => {
    if (!pronto || !logado || meu) return;
    request('GET', `/friends/status/${encodeURIComponent(userId)}`).then((r) => setRel(r?.data || {})).catch(() => setRel({}));
  }, [pronto, logado, meu, userId]);

  if (!pronto) return null;
  if (!logado) return <p><Link className="btn btn-primary" href={`/entrar?next=${encodeURIComponent('/pessoa/' + userId)}`}>Entrar para adicionar ou enviar mensagem</Link></p>;
  if (meu) return <p><Link className="btn btn-primary" href="/perfil">Editar perfil</Link></p>;

  const estado = rel?.status || rel?.relation || (rel?.isFriend ? 'FRIENDS' : rel?.requestSent ? 'SENT' : rel?.requestReceived ? 'RECEIVED' : 'NONE');
  const fid = rel?.friendshipId || rel?.id;
  async function acao(fn) {
    if (busy) return; setBusy(true); setErro('');
    try { await fn(); const r = await request('GET', `/friends/status/${encodeURIComponent(userId)}`); setRel(r?.data || {}); }
    catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setBusy(false);
  }
  const bt = {
    FRIENDS: ['Remover amigo', () => request('DELETE', `/friends/with/${encodeURIComponent(userId)}`), 'btn btn-outline'],
    ACCEPTED: ['Remover amigo', () => request('DELETE', `/friends/with/${encodeURIComponent(userId)}`), 'btn btn-outline'],
    SENT: ['Pedido enviado', null, 'btn btn-outline'],
    PENDING: ['Pedido enviado', null, 'btn btn-outline'],
    RECEIVED: ['Aceitar pedido', () => request('POST', `/friends/${fid}/accept`, { body: {} }), 'btn btn-primary'],
  }[estado] || ['Adicionar amigo', () => request('POST', `/friends/request/${encodeURIComponent(userId)}`, { body: {} }), 'btn btn-primary'];

  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className={bt[2]} disabled={busy || !bt[1]} onClick={() => bt[1] && acao(bt[1])}>{bt[0]}</button>
        <Link className="btn btn-outline" href={`/conversas/com/${userId}`}>Mensagem</Link>
        <AccoesUtilizador userId={userId} />
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
    </>
  );
}
