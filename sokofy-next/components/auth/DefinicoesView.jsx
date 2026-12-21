'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/format';
import Campo, { Erro, Ok } from './Campo';
import BotaoPush from './BotaoPush';
import PrefsNotificacoes from './PrefsNotificacoes';
import { analyticsAtivo, definirAnalytics } from '@/lib/analytics';

// Interruptor das estatísticas de utilização (lib/analytics.js). Com "Do Not Track" ou "Global Privacy Control" no browser fica sempre desligado.
function Estatisticas() {
  const [on, setOn] = useState(null);
  useEffect(() => { setOn(analyticsAtivo()); }, []);
  if (on === null) return null;
  const bloqueado = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true);
  return (
    <>
      <h2 className="nx-sec">Privacidade</h2>
      <div className="fg" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div><div className="u-label-sm">Estatísticas de utilização</div><div className="u-meta">{bloqueado ? 'Desligadas: o seu browser pede para não ser seguido.' : 'Ajudam-nos a melhorar a Sokofy. Sem nomes, e-mails nem moradas; pode desligar.'}</div></div>
        <label className="switch"><input type="checkbox" checked={on} disabled={bloqueado} onChange={(e) => { definirAnalytics(e.target.checked); setOn(e.target.checked); }} aria-label="Estatísticas de utilização" /><span className="switch__track" /><span className="switch__thumb" /></label>
      </div>
    </>
  );
}

export default function DefinicoesView() {
  const { sair } = useSession();
  const [pw, setPw] = useState({ atual: '', nova: '', nova2: '' });
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessoes, setSessoes] = useState(null);
  const set = (k) => (v) => setPw((o) => ({ ...o, [k]: v }));

  const carregar = useCallback(async () => {
    try { const d = (await request('GET', '/auth/sessions'))?.data; setSessoes(Array.isArray(d) ? d : d?.sessions || d?.items || []); }
    catch { setSessoes([]); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function mudar(e) {
    e.preventDefault();
    if (busy) return;
    if (!pw.atual) return setErro('Escreva a senha actual.');
    if (pw.nova.length < 8) return setErro('A nova senha tem de ter pelo menos 8 caracteres.');
    if (pw.nova !== pw.nova2) return setErro('As senhas novas não coincidem.');
    setErro(''); setOk(''); setBusy(true);
    try { await request('PUT', '/users/me/password', { body: { currentPassword: pw.atual, newPassword: pw.nova } }); setOk('Palavra-passe alterada.'); setPw({ atual: '', nova: '', nova2: '' }); }
    catch (err) { setErro(err?.message || 'Não foi possível alterar a senha.'); }
    setBusy(false);
  }
  async function terminar(id) { try { await request('DELETE', `/auth/sessions/${encodeURIComponent(id)}`); } catch {} carregar(); }
  async function terminarTodas() { try { await request('POST', '/auth/logout-all'); } catch {} await sair(); }

  return (
    <div className="nx-auth">
      <p><Link href="/perfil">‹ Perfil</Link></p>
      <form onSubmit={mudar} noValidate>
        <h1 className="nx-h" style={{ fontSize: 20 }}>Alterar palavra-passe</h1>
        <Erro msg={erro} /><Ok msg={ok} />
        <Campo label="Senha actual" name="atual" type="password" value={pw.atual} onChange={set('atual')} autoComplete="current-password" />
        <Campo label="Nova senha (mínimo 8)" name="nova" type="password" value={pw.nova} onChange={set('nova')} autoComplete="new-password" minLength={8} />
        <Campo label="Repetir a nova senha" name="nova2" type="password" value={pw.nova2} onChange={set('nova2')} autoComplete="new-password" minLength={8} />
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A guardar…' : 'Alterar senha'}</button>
      </form>
      <BotaoPush />
      <PrefsNotificacoes />
      <Estatisticas />
      <h2 className="nx-sec">Sessões iniciadas</h2>
      {sessoes === null ? <p className="u-caption">A carregar…</p> : !sessoes.length ? <p className="u-caption">Sem sessões para mostrar.</p> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {sessoes.map((s) => (
            <div key={s.id} className="nx-loja" style={{ justifyContent: 'space-between' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{s.device || s.userAgent || 'Dispositivo'}{s.current ? ' (este)' : ''}</div>
                <div className="u-caption">{timeAgo(s.lastUsedAt || s.updatedAt || s.createdAt)}</div>
              </div>
              {!s.current && <button className="btn btn-outline" type="button" onClick={() => terminar(s.id)}>Terminar</button>}
            </div>
          ))}
        </div>
      )}
      <button className="btn btn-outline" type="button" onClick={terminarTodas} style={{ width: '100%', marginTop: 16 }}>Terminar todas as sessões</button>
    </div>
  );
}
