'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';
import GoogleBotao from './GoogleBotao';
import FacebookBotao from './FacebookBotao';
import Campo, { Erro, emailValido } from './Campo';

export default function LoginForm({ next, email: inicial = '' }) {
  const { entrar } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState(inicial);
  const [pw, setPw] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const falhas = useRef({ n: 0, ate: 0 }); // só UX: o limite real é o rate limiting do backend

  async function enviar(e) {
    e.preventDefault();
    if (busy) return; // Enter repetido não dispara vários pedidos
    const espera = Math.ceil((falhas.current.ate - Date.now()) / 1000);
    if (espera > 0) return setErro(`Muitas tentativas. Aguarde ${espera} s e tente de novo.`);
    if (!emailValido(email)) return setErro('Insira um email válido.');
    if (!pw) return setErro('Escreva a sua senha.');
    setErro(''); setBusy(true);
    try { await entrar(email.trim(), pw); router.replace(caminhoSeguro(next)); }
    catch (err) {
      const c = err?.data?.code || err?.code;
      setErro(c === 'EMAIL_NOT_VERIFIED' ? 'Credenciais inválidas ou conta não activa.' : err?.message || 'Não foi possível entrar.');
      const f = falhas.current; f.n = err?.networkError ? f.n : f.n + 1; if (f.n >= 5) { f.ate = Date.now() + 30000; f.n = 0; }
      setBusy(false);
    }
  }
  return (
    <form onSubmit={enviar} noValidate>
      <h1 className="nx-h">Entrar</h1>
      <p className="nx-sub">Bem-vindo de volta à Sokofy.</p>
      <Erro msg={erro} />
      <Campo label="Email" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" inputMode="email" autoCapitalize="none" required />
      <Campo label="Senha" name="password" type="password" value={pw} onChange={setPw} autoComplete="current-password" required />
      <p style={{ textAlign: 'right', margin: '-4px 0 14px' }}><Link href="/recuperar">Esqueceu a senha?</Link></p>
      <button className="btn btn-p" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A entrar…' : 'Entrar'}</button>
      <GoogleBotao next={next} />
      <FacebookBotao next={next} />
      <p style={{ textAlign: 'center', marginTop: 16 }}>Ainda não tem conta? <Link href={next ? `/registar?next=${encodeURIComponent(next)}` : '/registar'}>Criar conta</Link></p>
    </form>
  );
}
