'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Campo, { Erro, Ok } from './Campo';

export default function VerifyForm({ email }) {
  const router = useRouter();
  const { recarregar } = useSession();
  const [code, setCode] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  async function verificar(e) {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6) return setErro('Introduza o código de 6 dígitos.');
    setErro(''); setBusy(true);
    try { await request('POST', '/auth/verify-email', { body: { email, code } }); await recarregar(); router.replace('/perfil'); }
    catch (err) { setErro(err?.message || 'Código inválido ou expirado.'); setBusy(false); }
  }
  async function reenviar(e) {
    e.preventDefault();
    try { await request('POST', '/auth/resend-verification', { body: { email } }); setOk('Novo código enviado.'); setErro(''); }
    catch (err) { setErro(err?.message || 'Não foi possível reenviar.'); }
  }
  if (!email) return <div className="nx-empty"><h3>Falta o email</h3><p>Abra esta página a partir do email de verificação.</p></div>;
  return (
    <form onSubmit={verificar} noValidate>
      <h1 className="nx-h">Verificar email</h1>
      <p className="nx-sub">Enviámos um código de 6 dígitos para <b>{email}</b>.</p>
      <Erro msg={erro} /><Ok msg={ok} />
      <Campo label="Código" name="code" value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" style={{ textAlign: 'center', fontSize: 22, letterSpacing: 8, fontWeight: 700 }} required />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A verificar…' : 'Verificar'}</button>
      <p style={{ textAlign: 'center', marginTop: 16 }}>Não recebeu? <a href="#" onClick={reenviar}>Reenviar código</a></p>
    </form>
  );
}
