'use client';
import { useEffect } from 'react';
import { instantaneo, subscrever } from '@/lib/avisos';
import { desbloquearSons, tocar } from '@/lib/sfx';

// Arranque: desbloqueia o áudio no primeiro toque, dá o "tap" nos controlos principais (como no www)
// e aplica a preferência "Reduzir animações".
export default function Sons() {
  useEffect(() => { // push recebido com a aplicação aberta (mensagem do SDK do Firebase para a página)
    const sw = navigator.serviceWorker; if (!sw) return;
    const ouvir = (e) => { if (e.data?.isFirebaseMessaging && e.data.messageType === 'push-received') tocar('notif'); };
    sw.addEventListener('message', ouvir); sw.startMessages?.();
    return () => sw.removeEventListener('message', ouvir);
  }, []);
  useEffect(() => {
    try { document.documentElement.toggleAttribute('data-motion-reduced', localStorage.getItem('bz_motion') === 'reduced'); } catch {}
    const tap = (e) => { const t = e.target?.closest?.('.bn-item, .feed-tab-btn, .btn-primary, .sheet-item, .cs-item, .tb-btn, .cat-chip'); if (t && !t.disabled) tocar('tap'); };
    // Som do aviso (como toast() no www): só para avisos novos ou repetidos.
    const vistos = new Map();
    const parar = subscrever(() => instantaneo().forEach((t) => {
      if (t.progresso || t.saida != null || vistos.get(t.id) === t.conta) return;
      vistos.set(t.id, t.conta); tocar(t.tipo);
    }));
    document.addEventListener('pointerdown', desbloquearSons, true);
    document.addEventListener('keydown', desbloquearSons, true);
    document.addEventListener('click', tap, true);
    return () => {
      parar();
      document.removeEventListener('pointerdown', desbloquearSons, true);
      document.removeEventListener('keydown', desbloquearSons, true);
      document.removeEventListener('click', tap, true);
    };
  }, []);
  return null;
}
