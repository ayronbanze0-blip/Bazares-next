'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

// Google Analytics 4 e Meta Pixel: só carregam com consentimento e só em páginas públicas.
const GA = process.env.NEXT_PUBLIC_GA_ID, PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const PUBLICA = /^\/($|(produto|produtos|loja|lojas|categorias|hashtag|pesquisa)(\/|$))/;
const CHAVE = 'sokofy_mkt';
const carregar = (src) => { if (document.querySelector(`script[src="${src}"]`)) return; const e = document.createElement('script'); e.async = true; e.src = src; document.head.appendChild(e); };
const EVENTOS = { product_viewed: ['view_item', 'ViewContent'], search_performed: ['search', 'Search'], checkout_started: ['begin_checkout', 'InitiateCheckout'], order_created: ['purchase', 'Purchase'] };
// Endereço sem parâmetros privados: só o caminho e os utm_*.
const limpo = () => { const q = [...new URLSearchParams(location.search)].filter(([k]) => k.startsWith('utm_')); return location.origin + location.pathname + (q.length ? `?${new URLSearchParams(q)}` : ''); };

export default function Marketing() {
  const caminho = usePathname();
  const [escolha, setEscolha] = useState(null), [prontos, setProntos] = useState(false);
  useEffect(() => {
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return setEscolha('nao');
    try { setEscolha(localStorage.getItem(CHAVE) || ''); } catch { setEscolha(''); }
  }, []);
  const publica = PUBLICA.test(caminho);
  const activo = escolha === 'sim' && (prontos || publica);

  useEffect(() => {
    if (!activo) return;
    setProntos(true);
    if (GA) carregar(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
    if (PIXEL) carregar('https://connect.facebook.net/en_US/fbevents.js');
  }, [activo]);
  useEffect(() => { // filas criadas antes dos scripts, para nenhum evento se perder
    if (escolha !== 'sim' || !publica) return;
    if (GA) {
      if (!window.gtag) { window.dataLayer = []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', GA, { send_page_view: false, page_location: limpo() }); }
      window.gtag('event', 'page_view', { page_location: limpo() });
    }
    if (PIXEL) {
      if (!window.fbq) {
        const f = window.fbq = function (...a) { f.callMethod ? f.callMethod(...a) : f.queue.push(a); };
        f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; f.disablePushState = true;
        f('set', 'autoConfig', false, PIXEL); f('init', PIXEL);
      }
      window.fbq('track', 'PageView');
    }
  }, [escolha, publica, caminho]);

  useEffect(() => {
    if (escolha !== 'sim') return;
    const ouvir = (e) => {
      const { evento, props = {} } = e.detail || {}, nomes = EVENTOS[evento];
      if (!nomes) return;
      const dados = { currency: 'MZN', value: Number(props.price ?? props.total) || 0 };
      window.gtag?.('event', nomes[0], { ...dados, page_location: limpo(), transaction_id: props.order_id || undefined });
      window.fbq?.('track', nomes[1], props.product_id ? { ...dados, content_ids: [props.product_id], content_type: 'product' } : dados);
    };
    window.addEventListener('sokofy:evento', ouvir);
    return () => window.removeEventListener('sokofy:evento', ouvir);
  }, [escolha]);

  if (!GA && !PIXEL) return null;
  const escolher = (v) => { try { localStorage.setItem(CHAVE, v); } catch {} const recarregar = escolha === 'sim' && v === 'nao'; setEscolha(v); if (recarregar) location.reload(); };
  return (
    <>
      {(escolha === '' && publica) || (caminho === '/privacidade' && escolha !== null) ? (
        <div role="region" aria-label="Cookies de marketing" style={{ position: 'fixed', left: 12, right: 12, bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))', zIndex: 9000, maxWidth: 480, margin: '0 auto', padding: 12, background: 'var(--surf)', border: '1px solid var(--brd)', borderRadius: 14, boxShadow: '0 8px 30px rgba(0,0,0,.2)' }}>
          <p style={{ margin: '0 0 8px', fontSize: 13 }}>Podemos usar cookies do Google e da Meta para medir anúncios?</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => escolher('sim')}>Aceitar</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => escolher('nao')}>Recusar</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
