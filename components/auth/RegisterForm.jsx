'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';
import GoogleBotao from './GoogleBotao';
import FacebookBotao from './FacebookBotao';
import Campo, { Erro } from './Campo';
import { primeiroErro, regras } from '@/lib/validar';

export default function RegisterForm({ next }) {
  const { registar } = useSession();
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' });
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  async function enviar(e) {
    e.preventDefault();
    if (busy) return;
    const e1 = primeiroErro([[f.name, regras.minimo(2, 'Escreva o seu nome completo.')], [f.email, regras.email()], [f.pw, regras.minimo(8, 'A senha tem de ter pelo menos 8 caracteres.')], [f.pw2, regras.igual(f.pw, 'As senhas não coincidem.')]]);
    if (e1) return setErro(e1);
    setErro(''); setBusy(true);
    try { await registar({ name: f.name.trim(), email: f.email.trim(), password: f.pw }); router.replace(caminhoSeguro(next)); }
    catch (err) {
      // Conta criada mas o login automático falhou: manda para entrar com o email preenchido (como o vanilla).
      if (err?.status && err.status < 400) return router.replace('/entrar?email=' + encodeURIComponent(f.email));
      setErro(err?.message || 'Não foi possível criar a conta.'); setBusy(false);
    }
  }
  return (
    <form onSubmit={enviar} noValidate>
      <h1 className="nx-h">Criar conta</h1>
      <p className="nx-sub">Compre e venda em Moçambique, com a mesma conta.</p>
      <Erro msg={erro} />
      <Campo label="Nome completo" name="name" value={f.name} onChange={set('name')} autoComplete="name" autoCapitalize="words" maxLength={100} required />
      <Campo label="Email" name="email" type="email" value={f.email} onChange={set('email')} autoComplete="email" inputMode="email" autoCapitalize="none" required />
      <Campo label="Senha (mínimo 8)" name="pw" type="password" value={f.pw} onChange={set('pw')} autoComplete="new-password" minLength={8} required />
      <Campo label="Repetir a senha" name="pw2" type="password" value={f.pw2} onChange={set('pw2')} autoComplete="new-password" minLength={8} required />
      <p className="u-caption">Ao criar conta aceita os <Link href="/termos">Termos de uso</Link> e a <Link href="/privacidade">Política de privacidade</Link>.</p>
      <button className="btn btn-p" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A criar…' : 'Criar conta'}</button>
      <GoogleBotao next={next} />
      <FacebookBotao next={next} />
      <p style={{ textAlign: 'center', marginTop: 16 }}>Já tem conta? <Link href={next ? `/entrar?next=${encodeURIComponent(next)}` : '/entrar'}>Entrar</Link></p>
    </form>
  );
}
