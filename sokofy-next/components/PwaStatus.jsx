'use client';
import { useEffect, useState } from 'react';
import { aoMudar } from '@/lib/fila-acoes';
import Mente from '@/lib/mente';

// PWA: (1) aviso "sem ligação" e evento de volta online (os pedidos pendentes recarregam sozinhos),
// (2) botão "Instalar" quando o browser permite, (3) "Nova versão disponível" com atualização a pedido.
export default function PwaStatus() {
  const [off, setOff] = useState(false);
  const [inst, setInst] = useState(null);
  const [nova, setNova] = useState(null);
  const [volta, setVolta] = useState(false);
  const [pend, setPend] = useState(0);
  const [lenta, setLenta] = useState(false);
  // Ligação lenta ou poupança de dados (Mente.rede): imagens mais leves daqui em diante e vídeos só a pedido.
  useEffect(() => {
    const ver = (q) => { window.__bzPoupar = !!q.poupar; document.documentElement.toggleAttribute('data-poupar', !!q.poupar); setLenta(q.nivel === 'lenta'); };
    try { ver(Mente.rede.qualidade()); return Mente.rede.aoMudar(ver); } catch { return undefined; }
  }, []);
  useEffect(() => aoMudar(setPend), []); // acções guardadas à espera de rede (gostos, favoritos)

  useEffect(() => {
    setOff(!navigator.onLine);
    const on = () => { setOff(false); setVolta(true); setTimeout(() => setVolta(false), 3000); window.dispatchEvent(new Event('sokofy:online')); };
    const of = () => setOff(true);
    const bip = (e) => { e.preventDefault(); try { if (localStorage.getItem('sokofy_inst_no') === '1') return; } catch {} setInst(e); };
    const ok = () => setInst(null);
    window.addEventListener('online', on); window.addEventListener('offline', of); window.addEventListener('beforeinstallprompt', bip); window.addEventListener('appinstalled', ok);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', of); window.removeEventListener('beforeinstallprompt', bip); window.removeEventListener('appinstalled', ok); };
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
    let recarregou = false;
    const ctl = () => { if (!recarregou && sessionStorage.getItem('sokofy_upd') === '1') { recarregou = true; sessionStorage.removeItem('sokofy_upd'); location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', ctl);
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      const vigia = (w) => w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) setNova(w); });
      if (reg.waiting && navigator.serviceWorker.controller) setNova(reg.waiting);
      reg.addEventListener('updatefound', () => reg.installing && vigia(reg.installing));
      const verificar = () => reg.update().catch(() => {});
      const t = setInterval(verificar, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) verificar(); });
      return () => clearInterval(t);
    }).catch(() => {});
    return () => navigator.serviceWorker.removeEventListener('controllerchange', ctl);
  }, []);

  if (off) return <div className="nx-banner nx-banner--off" role="status">Sem ligação. {pend ? `${pend} ${pend === 1 ? 'ação' : 'ações'} por enviar quando a internet voltar.` : 'Algumas páginas podem estar desatualizadas.'}</div>;
  if (nova) return <div className="nx-banner" role="status"><span>Nova versão disponível.</span><button type="button" onClick={() => { try { sessionStorage.setItem('sokofy_upd', '1'); } catch {} nova.postMessage({ type: 'SKIP_WAITING' }); }}>Atualizar</button></div>;
  if (inst) return <div className="nx-banner" role="region" aria-label="Instalar aplicação"><span>Instale a Sokofy no seu telemóvel.</span><span style={{ display: 'flex', gap: 6 }}><button type="button" onClick={async () => { inst.prompt(); await inst.userChoice.catch(() => {}); setInst(null); }}>Instalar</button><button type="button" style={{ background: 'transparent' }} aria-label="Agora não" onClick={() => { try { localStorage.setItem('sokofy_inst_no', '1'); } catch {} setInst(null); }}>×</button></span></div>;
  if (volta) return <div className="nx-banner" role="status">Ligação reposta.</div>;
  if (lenta) return <div className="nx-banner" role="status">Ligação lenta — a poupar dados (imagens mais leves e vídeos só quando tocar).</div>;
  return null;
}
