'use client';
import { Entrada } from '@/components/descoberta/Cadeia';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import { desilenciar, lojasSilenciadas, usarUtilizador } from '@/lib/ocultar';
import Icone from '@/components/Icone';
import { definirVolume, ligarSons, sonsLigados, volumeSons } from '@/lib/sfx';

// Secções "Mensagens", "Pedidos e moradas", "Dados" e as listas de bloqueados/silenciados do settings.html.
const Linha = ({ ico, t, s, f }) => <button type="button" className="st-row" onClick={f}><span className="st-ic"><Icone n={ico} s={18} w={2} /></span><span className="st-main"><b>{t}</b><small>{s}</small></span><span className="st-chev"><Icone n="chevronRight" s={16} w={2} /></span></button>;
const Cartao = ({ titulo, children }) => <><h2 className="bz-sect-h">{titulo}</h2><div className="st-card">{children}</div></>;

function useMais() {
  const router = useRouter();
  return (id) => { try { sessionStorage.setItem('bz_mais_goto', id); } catch {} router.push('/mais'); };
}

export function Mensagens({ abrir }) {
  const router = useRouter();
  return (
    <Cartao titulo="Mensagens">
      <Linha ico="bell" t="Alertas neste dispositivo" s="Receba alertas mesmo com a aplicação fechada" f={() => abrir('avisos')} />
      <Linha ico="user" t="Contas bloqueadas" s="Utilizadores que não lhe podem enviar mensagens" f={() => abrir('privacidade')} />
      <Linha ico="chat" t="Abrir conversas" s="Aceder às suas mensagens" f={() => router.push('/conversas')} />
    </Cartao>
  );
}

export function Compras() {
  const router = useRouter(), mais = useMais();
  return (
    <Cartao titulo="Pedidos e moradas">
      <Linha ico="box" t="Os meus pedidos" s="Acompanhe o estado das suas compras" f={() => router.push('/encomendas')} />
      <Linha ico="pin" t="Moradas de entrega" s="Adicione ou edite onde recebe as encomendas" f={() => mais('addr')} />
      <Linha ico="clock" t="Vistos recentemente" s="Produtos que consultou há pouco" f={() => mais('recent')} />
    </Cartao>
  );
}

const PREFS = ['bz_theme', 'bz_accent', 'bz_sfx', 'bz_sfx_vol', 'bz_datasaver', 'bz_motion', 'notif_orders', 'notif_chat', 'notif_promo', 'bz_post_visibility', 'bz_post_visibility_pending', 'bz_hm_groups', 'bz_pf_groups', 'bz_sb_groups'];

export function Dados() {
  const router = useRouter();
  const mais = useMais();
  async function limpar() {
    let ok = true;
    try { if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k))); } catch { ok = false; }
    try { sessionStorage.clear(); } catch { ok = false; }
    avisar(ok ? 'Cache limpa. A aplicação vai recarregar ao navegar.' : 'Não foi possível limpar tudo. Tente de novo.', ok ? 'ok' : 'warn');
  }
  async function repor() {
    if (!(await confirmar('Repõe o tema, a cor, os sons, a poupança de dados, as animações e as preferências de alertas. A sua conta e os seus dados não são alterados.', { titulo: 'Repor definições', confirmar: 'Repor', perigo: true }))) return;
    try { PREFS.forEach((k) => localStorage.removeItem(k)); } catch {}
    avisar('Definições repostas.', 'ok'); setTimeout(() => window.location.reload(), 700);
  }
  return (
    <Cartao titulo="Dados e armazenamento">
      <Linha ico="rotateLeft" t="Conteúdo removido" s="Veja o que foi retirado e peça revisão" f={() => router.push('/recursos')} />
      <Linha ico="clipboard" t="Exportar os meus dados" s="Peça uma cópia das informações da sua conta" f={() => mais('export')} />
      <Linha ico="refresh" t="Limpar a cache da aplicação" s="Liberta espaço no dispositivo sem apagar a conta" f={limpar} />
      <Linha ico="rotateLeft" t="Repor as definições da aplicação" s="Tema, cor, sons e alertas voltam ao estado original; a conta não é alterada" f={repor} />
    </Cartao>
  );
}

export function Bloqueios() {
  const { user } = useSession();
  const [bloq, setBloq] = useState(null), [mudas, setMudas] = useState([]);
  const ler = useCallback(() => {
    request('GET', '/users/blocked').then((r) => { const d = r?.data; setBloq((d?.users || d?.blocked || d?.blocks || (Array.isArray(d) ? d : [])).map((x) => x.user || x.blocked || x)); }).catch(() => setBloq(false));
  }, []);
  useEffect(() => { ler(); }, [ler]);
  useEffect(() => { usarUtilizador(user?.id); setMudas(lojasSilenciadas()); }, [user?.id]);
  async function desbloquear(id) {
    try { await request('DELETE', `/users/${encodeURIComponent(id)}/block`); avisar('Utilizador desbloqueado.', 'ok'); ler(); }
    catch (e) { avisar(e?.message || 'Não foi possível desbloquear.', 'err'); }
  }
  const item = (chave, nome, rotulo, f) => <div key={chave} className="st-row"><span className="st-main"><b>{nome}</b></span><button type="button" className="btn btn-ghost btn-sm" onClick={f}>{rotulo}</button></div>;
  return (
    <div className="st-card">
      <div className="st-sub">Contas bloqueadas</div>
      <Entrada rotulo="Ver perfis bloqueados" inicio={{ t: 'bloqueados', id: '', nome: 'Bloqueados' }} />
      {bloq === null ? <div className="st-note">A carregar…</div> : bloq === false ? <div className="st-note">Não foi possível carregar a lista.</div> : bloq.length ? bloq.map((u) => item(u.id, u.name || 'Utilizador', 'Desbloquear', () => desbloquear(u.id))) : <div className="st-note">Não bloqueou ninguém.</div>}
      <div className="st-sub">Lojas silenciadas</div>
      {mudas.length ? mudas.map((m) => item(m.id, m.name, 'Voltar a ver', () => { desilenciar(m.id); setMudas(lojasSilenciadas()); })) : <div className="st-note">Não silenciou nenhuma loja. Pode silenciar no menu ⋯ de uma publicação: deixa de a ver sem bloquear.</div>}
    </div>
  );
}

export function SonsDesempenho() {
  const [p, setP] = useState(null);
  useEffect(() => {
    const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    setP({ sons: sonsLigados(), volume: volumeSons(), poupar: ler('bz_datasaver') === '1', movimento: ler('bz_motion') === 'reduced' });
  }, []);
  if (!p) return null;
  const gravar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { avisar('Não foi possível guardar esta opção neste dispositivo.', 'warn'); return false; } };
  const interruptor = (ico, t, s, valor, mudar) => (
    <label className="st-row"><span className="st-ic"><Icone n={ico} s={18} w={2} /></span><span className="st-main"><b>{t}</b><small>{s}</small></span><span className="switch"><input type="checkbox" checked={valor} onChange={(e) => mudar(e.target.checked)} /><span className="switch__track" /><span className="switch__thumb" /></span></label>
  );
  return (
    <Cartao titulo="Sons e desempenho">
      {interruptor('volumeOn', 'Sons da aplicação', 'Sinais sonoros em toques, gostos, carrinho e mensagens', p.sons, (v) => { ligarSons(v); setP({ ...p, sons: v }); })}
      <div className="st-row"><span className="st-ic st-ic--amb"><Icone n="sliders" s={18} w={2} /></span><span className="st-main"><b>Volume dos sons</b><small>Escolha o nível; toque para ouvir uma amostra</small></span>
        <div className="st-seg" role="group" aria-label="Volume dos sons">{[['low', 'Baixo'], ['mid', 'Médio'], ['high', 'Alto']].map(([v, t]) => <button key={v} type="button" className={p.volume === v ? 'on' : ''} aria-pressed={p.volume === v} onClick={() => { definirVolume(v); setP({ ...p, volume: v }); }}>{t}</button>)}</div></div>
      {interruptor('image', 'Poupança de dados', 'Carrega fotografias mais leves; útil com ligação lenta ou pouco saldo', p.poupar, (v) => { if (gravar('bz_datasaver', v ? '1' : null)) setP({ ...p, poupar: v }); })}
      {interruptor('pause', 'Reduzir animações', 'Transições mais simples e melhor desempenho', p.movimento, (v) => { if (gravar('bz_motion', v ? 'reduced' : null)) { document.documentElement.toggleAttribute('data-motion-reduced', v); setP({ ...p, movimento: v }); } })}
    </Cartao>
  );
}
