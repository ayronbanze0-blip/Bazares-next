'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import Icone from '@/components/Icone';
import Conversas from './Conversas';

// Casca do chat.html: <div class="chat-root"> com .chat-sidebar (lista) e .chat-pane (conversa aberta).
// Até 700 px só se vê um painel de cada vez (.mob-show): a lista em /conversas, a conversa nas outras rotas.
export function ChatVazio() {
  return (
    <div className="chat-empty-pane">
      <div className="ico"><Icone n="chat" s={52} w={2} /></div>
      <p>Seleccione uma conversa para começar</p>
    </div>
  );
}

export default function ChatShell({ children }) {
  const caminho = usePathname() || '';
  const router = useRouter();
  const m = /^\/conversas\/([^/]+)/.exec(caminho);
  const aberta = !!m;
  const ativo = m && m[1] !== 'com' ? decodeURIComponent(m[1]) : null;
  const [bot, setBot] = useState(false);
  // O chat.html usa <main class="chat-main-wrap"> (sem margens nem padding).
  useEffect(() => { const el = document.getElementById('main'); el?.classList.add('chat-main-wrap'); return () => el?.classList.remove('chat-main-wrap'); }, []);
  async function falarComBot() {
    if (bot) return;
    setBot(true);
    try { const c = (await request('GET', '/chat/bazarbot'))?.data?.chat; if (!c?.id) avisar('Mano Soko indisponível de momento.', 'warn'); else router.push(`/conversas/${encodeURIComponent(c.id)}`); }
    catch (e) { avisar(e?.message || 'Mano Soko indisponível de momento.', 'warn'); }
    setBot(false);
  }
  return (
    <div className="pg-chat">
      <div className="chat-root" id="chat-root">
        <div className={`chat-sidebar${aberta ? '' : ' mob-show'}`} id="chat-sidebar"><Conversas ativo={ativo} /></div>
        <div className={`chat-pane${aberta ? ' mob-show' : ''}`} id="chat-pane">{children}</div>
      </div>
      <button type="button" className={`chat-bot-fab${aberta ? ' oculto-mob' : ''}`} onClick={falarComBot} disabled={bot} aria-label="Falar com o Mano Soko" title="Falar com o Mano Soko"><Icone n="bot" s={24} w={2} /></button>
    </div>
  );
}
