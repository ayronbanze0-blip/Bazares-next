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
import { Linha } from '@/components/mk/Pecas';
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
  const [escuro, setEscuro] = useState(false);
  useEffect(() => { setEscuro(document.documentElement.dataset.theme === 'dark'); }, [sec]);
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
    catch (e) {
      // 409: há dinheiro ou compromissos por resolver — mostra cada um com o caminho para o tratar.
      if (e?.data?.blockers?.length) setEliminar((x) => x && { ...x, falta: e.data.blockers });
      else avisar(e?.message || 'Não foi possível eliminar.', 'err');
    }
    setBusy(false);
  }
  async function terminar(id) { try { await request('DELETE', `/auth/sessions/${encodeURIComponent(id)}`); } catch {} carregar(); }
  async function terminarTodas() { try { await request('POST', '/auth/logout-all'); } catch {} await sair(); }

  const abrir = (alvo) => { setSec(alvo); window.scrollTo(0, 0); };
  const grupo = (titulo, linhas) => (<>
    <h2 className="mk-h">{titulo}</h2>
    <div className="mk-lista">{linhas.map(([ico, t, alvo, valor]) => <Linha key={t} icone={ico} texto={t} valor={valor} {...(alvo.startsWith('/') ? { href: alvo } : { onClick: () => abrir(alvo) })} />)}</div>
  </>);

  return (
    <div className="mk">
      <div id="st-root">
        {sec ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSec('')}><Icone n="chevronLeft" s={16} w={2} /> Configurações</button> : (
          <div className="mk" style={{ padding: 0, minHeight: 0 }}>
            {grupo('Conta', [['lock', 'Privacidade da conta', 'privacidade'], ['bell', 'Notificações', 'avisos'], ['globe', 'Idioma', 'aparencia', 'Português'], ['moon', 'Tema', 'aparencia', escuro ? 'Escuro' : 'Claro']])}
            {grupo('Pagamentos', [['wallet', 'Meus pagamentos', '/carteira/historico'], ['card', 'Adicionar método de pagamento', '/carteira']])}
            {grupo('Suporte', [['helpCircle', 'Central de ajuda', '/suporte'], ['chat', 'Fale conosco', '/suporte'], ['clipboard', 'Termos e condições', '/termos'], ['shield', 'Política de privacidade', '/privacidade']])}
            {grupo('Mais opções', [['user', 'Editar perfil', '/perfil?edit=1'], ['lock', 'Palavra-passe e sessões', 'acesso'], ['volumeOn', 'Sons e desempenho', 'sons'], ['chat', 'Mensagens', 'mensagens'], ['box', 'Pedidos e moradas', 'compras'], ['folder', 'Dados e armazenamento', 'dados']])}
            <button type="button" className="mk-btn mk-sair" onClick={sair}><Icone n="logout" s={18} w={2} /> Sair da conta</button>
            <button type="button" className="mk-perigo" onClick={() => setEliminar({ confirmado: '', senha: '' })}>Eliminar conta</button>
          </div>
        )}
        {eliminar && (
        <Camada fechar={() => setEliminar(null)} titulo="Eliminar conta">
          <p className="u-mb-10"><strong>Tem a certeza do que vai fazer?</strong></p>
          <p style={{ fontSize: 13, color: 'var(--t3)', marginBottom: 14 }}>Esta acção é irreversível. Os seus dados pessoais, publicações e produtos são removidos. As encomendas, mensagens e avaliações partilhadas ficam no histórico da outra pessoa, com o nome «Conta eliminada».</p>
          {eliminar.falta && <div className="alert a-err" role="alert">
            <b>Antes de eliminar a conta, resolva:</b>
            {eliminar.falta.map((x) => <a key={x.code} href={x.link} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}><span style={{ flex: 1 }}>{x.message}</span><Icone n="arrowRight" s={16} w={2} /></a>)}
          </div>}
          <div className="fg"><label htmlFor="del-acc-confirm">Para confirmar, escreva <b>ELIMINAR</b></label><input id="del-acc-confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ELIMINAR" value={eliminar.confirmado} onChange={(e) => setEliminar({ ...eliminar, confirmado: e.target.value })} /></div>
          {user?.hasPassword !== false && <div className="fg"><label htmlFor="del-acc-pw">Senha da conta</label><input id="del-acc-pw" type="password" autoComplete="current-password" placeholder="Introduza a sua senha" value={eliminar.senha} onChange={(e) => setEliminar({ ...eliminar, senha: e.target.value })} /></div>}
          <div className="u-flex-g9"><button type="button" className="btn btn-danger u-flex1" disabled={busy || eliminar.confirmado.trim().toUpperCase() !== 'ELIMINAR' || (user?.hasPassword !== false && !eliminar.senha)} onClick={eliminarConta}>Sim, eliminar a conta</button><button type="button" className="btn btn-ghost u-flex1" onClick={() => setEliminar(null)}>Voltar</button></div>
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
