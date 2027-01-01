'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
export default function AbrirConversa({ userId }) {
  const router = useRouter();
  const [erro, setErro] = useState('');
  useEffect(() => {
    request('GET', `/chat/with/${encodeURIComponent(userId)}`).then((r) => { const c = r?.data?.chat || r?.data; c?.id ? router.replace(`/conversas/${c.id}`) : setErro('Conversa indisponível.'); }).catch((e) => setErro(e?.message || 'Não foi possível abrir a conversa.'));
  }, [userId, router]);
  return erro ? <p className="alert a-err chat-alert" role="alert">{erro}</p> : <div className="chat-empty-pane" aria-busy="true" role="status"><span className="spinner spinner-dark" /><p>A abrir conversa…</p></div>;
}
