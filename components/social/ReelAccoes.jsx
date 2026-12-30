'use client';
import { eServico } from '@/lib/categorias';
import { useState } from 'react';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import BotaoGosto from './BotaoGosto';
import ErrorBoundary from '@/components/ErrorBoundary';
import PartilharFeed from './PartilharFeed';

// Painel de comentários só descarrega quando alguém o abre (code splitting).
const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false, loading: () => <div className="sheet-bd"><div className="sheet-panel" role="status" aria-busy="true">A carregar…</div></div> });
const Balao = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;

export default function ReelAccoes({ r }) {
  const [aberto, setAberto] = useState(false);
  const [nc, setNc] = useState(Number(r.commentCount ?? r._count?.comments ?? 0));
  const [guardado, setGuardado] = useState(!!r.product?.isFavorite);
  async function guardar() {
    if (!r.product?.id) return;
    const era = guardado; setGuardado(!era);
    try { await request('POST', `/products/${encodeURIComponent(r.product.id)}/favorite`); } catch { setGuardado(era); }
  }
  return (
    <>
      <div className="reel-actions">
        <BotaoGosto tipo="REEL" id={r.id} item={r} cor="#fff" pedirLogin={() => setAberto(true)} />
        <button type="button" className="reel-action-btn" onClick={() => setAberto(true)} aria-label="Comentários"><Balao />{nc || ''}</button>
        <button type="button" className={`reel-action-btn${guardado ? ' faved' : ''}${r.product?.id ? '' : ' reel-action-btn--disabled'}`} onClick={guardar} disabled={!r.product?.id}><Icone n="bookmark" s={29} w={2} />Guardar</button>
        <PartilharFeed tipo="REEL" id={r.id} cor="#fff" titulo={r.caption || ''} contagem={Number(r.shareCount ?? 0) || null} />
        {(r.product?.slug || r.product?.id || r.productId) && <Link className="reel-action-btn" href={`/produto/${r.product?.slug || r.product?.id || r.productId}`} style={{ color: '#fff' }}><Icone n={eServico(r.product?.category) ? 'store' : 'cart'} s={29} w={2} />{eServico(r.product?.category) ? 'Contratar' : 'Comprar'}</Link>}
      </div>
      {aberto && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo="REEL" id={r.id} aoMudarTotal={setNc} fechar={() => setAberto(false)} /></ErrorBoundary>}
    </>
  );
}
