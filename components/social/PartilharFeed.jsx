'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import FolhaPartilhar from './FolhaPartilhar';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? location.origin : '');
// Ligação pública do conteúdo (porta de shareTargetUrl).
export const ligacaoPublica = (tipo, id, slug) => (tipo === 'PRODUCT' ? `${SITE}/produto/${encodeURIComponent(slug || id)}` : tipo === 'ANNOUNCEMENT' ? `${SITE}/anuncios?announcement=${encodeURIComponent(id)}` : `${SITE}/reels?reel=${encodeURIComponent(id)}`);

// Botão de partilha: abre a FolhaPartilhar (amigo, feed, apps externas).
// Com `engajamento`, mostra também os números de GET /feed/:tipo/:id/engagement (gostos, não gostos, partilhas).
export default function PartilharFeed({ tipo, id, slug, titulo = '', cor, contagem = null, engajamento = false, classe, tam = 22, zeroVazio = false }) {
  const [n, setN] = useState(contagem), [aberto, setAberto] = useState(false), [eng, setEng] = useState(null);
  useEffect(() => { if (!engajamento) return; let v = true; request('GET', `/feed/${tipo}/${encodeURIComponent(id)}/engagement`).then((r) => { if (!v) return; const d = r?.data || {}; setEng(d); if (d.shareCount != null) setN(Number(d.shareCount)); }).catch(() => {}); return () => { v = false; }; }, [engajamento, tipo, id]);
  const btn = { display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 0, color: cor || 'inherit', cursor: 'pointer', padding: 6, font: 'inherit' };
  return (
    <>
      {eng && (eng.likeCount > 0 || eng.dislikeCount > 0) && <span className="u-caption" style={{ color: cor }}>{eng.likeCount || 0} gostos · {eng.dislikeCount || 0} não gostos</span>}
      {classe ? <button type="button" className={classe} title="Partilhar" onClick={(e) => { e.stopPropagation(); setAberto(true); }}><svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></svg> <span>{zeroVazio ? n || '' : n ?? 0}</span></button>
      : <button type="button" style={btn} onClick={() => setAberto(true)} aria-label="Partilhar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></svg>{n > 0 ? n : ''}</button>}
      {aberto && <FolhaPartilhar tipo={tipo} id={id} url={ligacaoPublica(tipo, id, slug)} titulo={titulo || 'Sokofy'} aoPartilhar={setN} fechar={() => setAberto(false)} />}
    </>
  );
}
