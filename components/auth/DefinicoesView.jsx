'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import Camada from '@/components/ui/Camada';
import { avisar } from '@/lib/avisos';
import Icone from '@/components/Icone';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/format';
import Campo, { Erro, Ok } from './Campo';
import BotaoPush from './BotaoPush';
import { Bloqueios, Compras, Dados, Mensagens, SonsDesempenho } from './DefinicoesExtra';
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

const CORES = [['green', '#00E043', 'Verde Capulana'], ['ocean', '#00A3F5', 'Azul oceano'], ['violet', '#8A44FF', 'Violeta'], ['ruby', '#F5224F', 'Rubi'], ['amber', '#FFCE00', 'Amarelo sol']];
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };

// Aparência e poupança de dados: mesmas chaves do settings.html.
function Aparencia() {
  const [p, setP] = useState(null);
  useEffect(() => { setP({ escuro: document.documentElement.dataset.theme === 'dark', cor: ler('bz_accent') || 'ocean' }); }, []);
  if (!p) return null;
  const tema = (escuro) => { document.documentElement.dataset.theme = escuro ? 'dark' : 'light'; gravar('bz_theme', escuro ? 'dark' : 'light'); setP({ ...p, escuro }); };
  const cor = (id) => { document.documentElement.dataset.accent = id; gravar('bz_accent', id); setP({ ...p, cor: id }); };
  const interruptor = (titulo, sub, valor, mudar) => (
    <label className="st-row"><span className="st-main"><b>{titulo}</b><small>{sub}</small></span><span className="switch"><input type="checkbox" checked={valor} onChange={(e) => mudar(e.target.checked)} /><span className="switch__track" /><span className="switch__thumb" /></span></label>
  );
  return (
    <div className="st-card">
      {interruptor('Modo escuro', 'Tema da aplicação', p.escuro, tema)}
      <div className="st-row"><span className="st-main"><b>Idioma</b><small>Português (Moçambique)</small></span><span className="st-pill">Predefinido</span></div>
      <div className="st-row"><span className="st-main"><b>Moeda</b><small>Metical (MT)</small></span><span className="st-pill">Predefinido</span></div>
      <div className="st-row"><span className="st-main"><b>Cor de destaque</b>
        <span className="accent-pick">{CORES.map(([id, hex, nome]) => <button type="button" key={id} className="accent-sw" style={{ '--sw': hex }} aria-label={nome} aria-pressed={p.cor === id} onClick={() => cor(id)} />)}</span>
      </span></div>
    </div>
  );
}

export default function DefinicoesView() {
  const { user, sair } = useSession();
  const [eliminar, setEliminar] = useState(null);
  const [pw, setPw] = useState({ atual: '', nova: '', nova2: '' });
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessoes, setSessoes] = useState(null);
  const [sec, setSec] = useState('');
  const [q, setQ] = useState('');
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
  async function eliminarConta() {
    const { confirmado, senha } = eliminar;
    if (confirmado.trim().toUpperCase() !== 'ELIMINAR' || busy) return;
    setBusy(true);
    try { await request('DELETE', '/users/me', senha ? { body: { password: senha } } : undefined); setEliminar(null); await sair(); avisar('Conta eliminada. Até breve.', 'info'); window.location.assign('/'); }
    catch (e) { avisar(e?.message || 'Não foi possível eliminar.', 'err'); }
    setBusy(false);
  }
  async function terminar(id) { try { await request('DELETE', `/auth/sessions/${encodeURIComponent(id)}`); } catch {} carregar(); }
  async function terminarTodas() { try { await request('POST', '/auth/logout-all'); } catch {} await sair(); }

  const t = q.trim().toLowerCase();
  const grupos = [
    [['user', 'Perfil e contactos', 'Nome, fotografia e biografia', '/perfil?edit=1'], ['lock', 'Palavra-passe e sessões', 'Segurança e sessões iniciadas', 'acesso'], ['eye', 'Privacidade', 'Quem vê as suas publicações', 'privacidade']],
    [['sparkle', 'Aparência', 'Tema, cor, idioma e moeda', 'aparencia'], ['volumeOn', 'Sons e desempenho', 'Sons, poupança de dados e animações', 'sons'], ['bell', 'Notificações', 'Encomendas, mensagens e novidades', 'avisos'], ['chat', 'Mensagens', 'Chat e contas bloqueadas', 'mensagens'], ['users', 'Comunidades', 'Os seus grupos e novas comunidades', '/comunidades']],
    [['box', 'Pedidos e moradas', 'Encomendas e moradas de entrega', 'compras'], ['folder', 'Dados e armazenamento', 'Exportar dados e limpar cache', 'dados']],
    [['support', 'Ajuda e informação legal', 'Suporte, termos e privacidade', '/suporte']],
  ].map((g) => g.filter((r) => `${r[1]} ${r[2]}`.toLowerCase().includes(t))).filter((g) => g.length);
  const linha = ([ico, titulo, sub, alvo]) => {
    const dentro = <><span className="st-ic"><Icone n={ico} s={18} w={2} /></span><span className="st-main"><b>{titulo}</b><small>{sub}</small></span><span className="st-chev"><Icone n="chevronRight" s={16} w={2} /></span></>;
    return alvo.startsWith('/') ? <Link key={titulo} className="st-row" href={alvo}>{dentro}</Link> : <button key={titulo} type="button" className="st-row" onClick={() => { setSec(alvo); window.scrollTo(0, 0); }}>{dentro}</button>;
  };

  return (
    <div className="pg-body hm">
      <div className="st" id="st-root">
        {sec ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSec('')}><Icone n="chevronLeft" s={16} w={2} /> Definições</button> : (
          <>
            <section className="st-acct" aria-label="A sua conta">
              <span className="st-acct-av">{(user?.name || '?').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase()}</span>
              <span className="st-acct-t"><b>{user?.name || 'A sua conta'}</b><span>{user?.email || user?.phone || ''}</span></span>
              <span className="st-acct-role">{user?.bazar ? 'Vendedor' : 'Membro'}</span>
            </section>
            <label className="st-search"><Icone n="search" s={16} w={2} /><input id="st-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar nas definições" aria-label="Pesquisar nas definições" autoComplete="off" /></label>
            {grupos.length ? grupos.map((g) => <div key={g[0][1]}><h2 className="bz-sect-h">{({ user: 'Conta e privacidade', sparkle: 'Preferências', box: 'Compras', support: 'Suporte' })[g[0][0]] || 'Definições'}</h2><div className="st-card">{g.map(linha)}</div></div>) : <div className="st-empty">Nada encontrado</div>}
            <div className="st-card"><button type="button" className="st-row st-danger" onClick={sair}><span className="st-ic st-ic--danger"><Icone n="logout" s={18} w={2} /></span><span className="st-main"><b>Terminar sessão</b></span></button><button type="button" className="st-row st-danger" onClick={() => setEliminar({ confirmado: '', senha: '' })}><span className="st-ic st-ic--danger"><Icone n="close" s={18} w={2} /></span><span className="st-main"><b>Eliminar conta</b></span></button></div>
          </>
        )}
        {eliminar && (
        <Camada fechar={() => setEliminar(null)} titulo="Eliminar conta">
          <p className="u-mb-10"><strong>Tem a certeza do que vai fazer?</strong></p>
          <p style={{ fontSize: 13, color: 'var(--t3)', marginBottom: 14 }}>Esta acção é irreversível. A sua conta, produtos, pedidos, mensagens e avaliações serão eliminados para sempre. Se mudar de ideias, terá de criar uma conta nova do zero.</p>
          <div className="fg"><label htmlFor="del-acc-confirm">Para confirmar, escreva <b>ELIMINAR</b></label><input id="del-acc-confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ELIMINAR" value={eliminar.confirmado} onChange={(e) => setEliminar({ ...eliminar, confirmado: e.target.value })} /></div>
          {user?.hasPassword !== false && <div className="fg"><label htmlFor="del-acc-pw">Senha da conta</label><input id="del-acc-pw" type="password" autoComplete="current-password" placeholder="Introduza a sua senha" value={eliminar.senha} onChange={(e) => setEliminar({ ...eliminar, senha: e.target.value })} /></div>}
          <div className="u-flex-g9"><button type="button" className="btn btn-danger u-flex1" disabled={busy || eliminar.confirmado.trim().toUpperCase() !== 'ELIMINAR' || (user?.hasPassword !== false && !eliminar.senha)} onClick={eliminarConta}>Sim, eliminar tudo</button><button type="button" className="btn btn-ghost u-flex1" onClick={() => setEliminar(null)}>Voltar</button></div>
        </Camada>
      )}
      {sec === 'acesso' && (<div>
      <form onSubmit={mudar} noValidate>
        <h2 className="nx-sec">Alterar palavra-passe</h2>
        <Erro msg={erro} /><Ok msg={ok} />
        <Campo label="Senha actual" name="atual" type="password" value={pw.atual} onChange={set('atual')} autoComplete="current-password" />
        <Campo label="Nova senha (mínimo 8)" name="nova" type="password" value={pw.nova} onChange={set('nova')} autoComplete="new-password" minLength={8} />
        <Campo label="Repetir a nova senha" name="nova2" type="password" value={pw.nova2} onChange={set('nova2')} autoComplete="new-password" minLength={8} />
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A guardar…' : 'Alterar senha'}</button>
      </form>
      <h2 className="nx-sec">Sessões iniciadas</h2>
      {sessoes === null ? <p className="u-caption">A carregar…</p> : !sessoes.length ? <p className="u-caption">Sem sessões para mostrar.</p> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {sessoes.map((s) => (
            <div key={s.id} className="st-row" style={{ justifyContent: 'space-between' }}>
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
        </div>)}
        {sec === 'aparencia' && <Aparencia />}
        {sec === 'sons' && <SonsDesempenho />}
        {sec === 'avisos' && <div><BotaoPush /><PrefsNotificacoes /></div>}
        {sec === 'privacidade' && <div><Bloqueios /><Estatisticas /></div>}
        {sec === 'mensagens' && <Mensagens abrir={setSec} />}
        {sec === 'compras' && <Compras />}
        {sec === 'dados' && <Dados />}
      </div>
    </div>
  );
}
