'use client';
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import FotosPerfil from './FotosPerfil';
import Campo, { Erro, Ok } from './Campo';

export default function PerfilView() {
  const { user, sair, recarregar } = useSession();
  const [f, setF] = useState({ name: user?.name || '', bio: user?.bio || '', phone: user?.phone || '', location: user?.location || '' });
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  async function guardar(e) {
    e.preventDefault();
    if (busy) return;
    if (f.name.trim().length < 2) return setErro('Escreva o seu nome.');
    setErro(''); setOk(''); setBusy(true);
    try { await request('PUT', '/users/me', { body: { name: f.name.trim(), bio: f.bio, phone: f.phone, location: f.location } }); await recarregar(); setOk('Perfil actualizado.'); }
    catch (err) { setErro(err?.message || 'Não foi possível guardar.'); }
    setBusy(false);
  }
  const foto = user?.avatarUrl;
  return (
    <div className="nx-auth">
      <FotosPerfil />
      <div style={{ marginBottom: 16 }}><div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{user?.name}</div><div className="u-caption" style={{ overflowWrap: 'anywhere' }}>{user?.email}</div></div>
      <form onSubmit={guardar} noValidate>
        <h1 className="nx-h" style={{ fontSize: 20 }}>Editar perfil</h1>
        <Erro msg={erro} /><Ok msg={ok} />
        <Campo label="Nome" name="name" value={f.name} onChange={set('name')} maxLength={100} autoComplete="name" required />
        <Campo label="Sobre mim" name="bio" value={f.bio} onChange={set('bio')} maxLength={300} />
        <Campo label="Telefone" name="phone" type="tel" value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" />
        <Campo label="Localização" name="location" value={f.location} onChange={set('location')} autoComplete="address-level2" />
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A guardar…' : 'Guardar'}</button>
      </form>
      <p style={{ marginTop: 16 }}><Link href="/definicoes">Definições e segurança</Link></p>
      <button className="btn btn-outline" type="button" onClick={sair} style={{ width: '100%', marginTop: 8 }}>Terminar sessão</button>
    </div>
  );
}
