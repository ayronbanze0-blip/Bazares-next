'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import Campo, { Erro, emailValido } from './Campo';

// Recuperação em 2 passos: pedir código por email → código de 6 dígitos + nova senha.
export default function RecoverForm() {
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function pedir(e) {
    e.preventDefault();
    if (busy) return;
    if (!emailValido(email)) return setErro('Insira um email válido.');
    setErro(''); setBusy(true);
    try { await request('POST', '/auth/forgot-password', { body: { email: email.trim() } }); setInfo('Se o email existir, receberá um código.'); setPasso(2); }
    catch (err) { setErro(err?.message || 'Não foi possível enviar o código.'); }
    setBusy(false);
  }
  async function redefinir(e) {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6) return setErro('Introduza o código de 6 dígitos.');
    if (pw.length < 8) return setErro('A nova senha tem de ter pelo menos 8 caracteres.');
    setErro(''); setBusy(true);
    try { await request('POST', '/auth/reset-password', { body: { email: email.trim(), code, newPassword: pw } }); router.replace('/entrar?email=' + encodeURIComponent(email.trim())); }
    catch (err) { setErro(err?.message || 'Código inválido ou expirado.'); setBusy(false); }
  }
  return passo === 1 ? (
    <form onSubmit={pedir} noValidate>
      <h1 className="nx-h">Recuperar senha</h1>
      <p className="nx-sub">Enviamos um código de 6 dígitos para o seu email.</p>
      <Erro msg={erro} />
      <Campo label="Email" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" inputMode="email" autoCapitalize="none" required />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A enviar…' : 'Enviar código'}</button>
      <p style={{ textAlign: 'center', marginTop: 16 }}><Link href="/entrar">Voltar a entrar</Link></p>
    </form>
  ) : (
    <form onSubmit={redefinir} noValidate>
      <h1 className="nx-h">Nova senha</h1>
      <p className="nx-sub">Código enviado para <b>{email}</b>.</p>
      {info && <div className="alert a-ok" role="status" style={{ marginBottom: 12 }}>{info}</div>}
      <Erro msg={erro} />
      <Campo label="Código de verificação" name="code" value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" style={{ textAlign: 'center', fontSize: 22, letterSpacing: 8, fontWeight: 700 }} required />
      <Campo label="Nova senha (mínimo 8)" name="np" type="password" value={pw} onChange={setPw} autoComplete="new-password" minLength={8} required />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A guardar…' : 'Redefinir senha'}</button>
      <p style={{ textAlign: 'center', marginTop: 16 }}><a href="#" onClick={(e) => { e.preventDefault(); setPasso(1); setErro(''); }}>Usar outro email</a></p>
    </form>
  );
}
