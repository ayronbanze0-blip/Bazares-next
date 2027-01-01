'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';

let pedido; // uma só consulta por sessão
const ativos = () => (pedido ||= request('GET', '/soko-verification/ativos').then((r) => new Set(r?.data?.ids || [])).catch(() => { pedido = null; return new Set(); }));

export default function SeloSoko({ id }) {
  const [tem, setTem] = useState(false);
  useEffect(() => { let vivo = true; if (id) ativos().then((s) => vivo && setTem(s.has(id))); return () => { vivo = false; }; }, [id]);
  if (!tem) return null;
  return <svg width="15" height="15" viewBox="0 0 24 24" role="img" aria-label="Usuário verificado"><circle cx="12" cy="12" r="11" fill="#00B4FF" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
