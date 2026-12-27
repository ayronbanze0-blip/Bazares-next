'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { apiBase } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { useTempoReal, ouvirEventos } from '@/lib/realtime';
import { carregarConfig, carregarManifesto, limparManifesto, backendVivo, eventosDoManifesto, chavesDoEvento } from '@/lib/app-config';
import { rotaDe } from '@/lib/mente-rotas';
import { activo as scrollBloqueado } from '@/lib/scroll-lock';

// Liga o Next ao "backend como comandante" do vanilla: config de funcionalidades, manifesto (/app/bootstrap), comandos do servidor
// (app:command) e verificação de ligação por /health. Não renderiza nada.
const COOLDOWN = { refresh: 30000, logout: 30000, navigate: 3000, maintenance: 60000 };
// Páginas onde nunca se recarrega sozinho (o utilizador está a escrever ou a pagar).
const SEM_REFRESH = /^\/(conversas\/.+|reels|anuncios\/(novo|.+\/editar)|novo-produto|historias\/.+|checkout|entrar|registar|recuperar|definicoes|comunidades\/nova)/;

export default function AppInit() {
  const router = useRouter();
  const { pronto, logado, sair } = useSession();
  const ultimo = useRef({ refresh: 0 });

  useEffect(() => { carregarConfig(); }, []);
  useEffect(() => {
    if (!pronto) return;
    if (!logado) { limparManifesto(); return; }
    carregarManifesto(true).then(() => ouvirEventos(eventosDoManifesto()));
  }, [pronto, logado]);

  // Anti-loop: o servidor pode repetir um comando a cada ligação do socket.
  function cedo(cmd) {
    const t = cmd?.type, ms = COOLDOWN[t]; if (!ms) return false;
    try {
      const kT = 'bz_cmd_t_' + t, kI = 'bz_cmd_i_' + t;
      if (cmd.id != null && String(cmd.id) === sessionStorage.getItem(kI)) return true;
      if (Date.now() - Number(sessionStorage.getItem(kT) || 0) < ms) return true;
      sessionStorage.setItem(kT, String(Date.now())); if (cmd.id != null) sessionStorage.setItem(kI, String(cmd.id));
    } catch { /* sem sessionStorage */ }
    return false;
  }
  // Refresh suave: só se for seguro (separador visível, ninguém a escrever, sem modal) e no máximo 1× a cada 15 s.
  function refrescar() {
    if (document.hidden || SEM_REFRESH.test(location.pathname)) return;
    const a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
    if (scrollBloqueado() || document.querySelector('[role="dialog"]')) return;
    if (Date.now() - ultimo.current.refresh < 15000) return;
    ultimo.current.refresh = Date.now(); router.refresh();
  }
  function comando(cmd) {
    if (!cmd || cedo(cmd)) return;
    const p = cmd.payload || {};
    if (cmd.type === 'invalidate') return refrescar();
    if (cmd.type === 'toast') return avisar(p.message || '', p.kind === 'error' ? 'err' : p.kind || 'ok');
    if (cmd.type === 'navigate') { const [pg, qs] = String(p.to || '').split('?'); const r = /^[a-z0-9-]+\.html$/i.test(pg) ? rotaDe({ pagina: pg, params: Object.fromEntries(new URLSearchParams(qs || '')) }) : null; return r && router.push(r); }
    if (cmd.type === 'refresh') return location.reload();
    if (cmd.type === 'maintenance') return avisar(p.message || 'Manutenção em curso. Pode haver lentidão.', 'warn', 8000);
    if (cmd.type === 'logout') return sair?.();
  }
  useTempoReal((ev) => {
    if (ev.type === 'app:command') comando(ev.command);
    else if (ev.type === 'app:event') { if (chavesDoEvento(ev.nome, ev.data).length) refrescar(); }
  });

  // Ligação a sério: /health a cada 45 s (8 s quando offline), só com a página visível.
  useEffect(() => {
    let on = true, t = 0, vivo = true;
    const mudar = (v) => { if (v === on) return; on = v; avisar(v ? 'Ligação à internet recuperada.' : 'Sem ligação à internet. A aplicação volta a funcionar quando a rede regressar.', v ? 'ok' : 'warn', v ? 2500 : 6000); agendar(); };
    async function ver() { if (!vivo || document.visibilityState === 'hidden') return agendar(); mudar(await backendVivo(apiBase())); }
    function agendar() { clearTimeout(t); t = setTimeout(ver, on ? 45000 : 8000); }
    const vis = () => { if (document.visibilityState === 'visible') ver(); };
    document.addEventListener('visibilitychange', vis); agendar();
    return () => { vivo = false; clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return null;
}
