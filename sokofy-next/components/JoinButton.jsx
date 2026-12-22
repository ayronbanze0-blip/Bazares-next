'use client';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function JoinButton({ id, membro, pedido, aprovacao }) {
  const { logado } = useSession();
  const router = useRouter();
  const path = usePathname();
  const [estado, setEstado] = useState(membro ? 'membro' : pedido ? 'pedido' : 'fora');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  async function entrar() {
    if (!logado) return router.push('/entrar?next=' + encodeURIComponent(path || '/comunidades'));
    setBusy(true); setErro('');
    try { await request('POST', `/groups/${encodeURIComponent(id)}/join`, { body: {} }); setEstado(aprovacao ? 'pedido' : 'membro'); }
    catch (e) { setErro(e?.message || 'Não foi possível entrar.'); }
    setBusy(false);
  }
  if (estado === 'membro') return <span className="badge b-grn">Membro</span>;
  if (estado === 'pedido') return <span className="badge b-amb">Pedido enviado</span>;
  return <><button className="btn btn-primary" type="button" onClick={entrar} disabled={busy}>{busy ? 'A entrar…' : aprovacao ? 'Pedir para entrar' : 'Entrar'}</button>{erro && <span className="u-caption" role="alert"> {erro}</span>}</>;
}
