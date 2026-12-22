'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import BotaoGosto from './BotaoGosto';
import ErrorBoundary from '@/components/ErrorBoundary';
import PartilharFeed from './PartilharFeed';

// Painel de comentários só descarrega quando alguém o abre (code splitting).
const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false, loading: () => <div className="sheet-bd"><div className="sheet-panel" role="status" aria-busy="true">A carregar…</div></div> });
const Balao = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
const btn = { display: 'grid', justifyItems: 'center', gap: 2, background: 'none', border: 0, color: '#fff', fontSize: 12, cursor: 'pointer', padding: 6 };

export default function ReelAccoes({ r }) {
  const [aberto, setAberto] = useState(false);
  const [nc, setNc] = useState(Number(r.commentCount ?? r._count?.comments ?? 0));
  return (
    <>
      <div style={{ position: 'absolute', right: 8, bottom: 96, display: 'grid', gap: 10, color: '#fff' }}>
        <BotaoGosto tipo="REEL" id={r.id} item={r} cor="#fff" pedirLogin={() => setAberto(true)} />
        <button type="button" style={btn} onClick={() => setAberto(true)} aria-label="Comentários"><Balao />{nc || ''}</button>
        <PartilharFeed tipo="REEL" id={r.id} cor="#fff" titulo={r.caption || ''} contagem={Number(r.shareCount ?? 0) || null} />
      </div>
      {aberto && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo="REEL" id={r.id} aoMudarTotal={setNc} fechar={() => setAberto(false)} /></ErrorBoundary>}
    </>
  );
}
