'use client';
import { haptico } from '@/lib/haptico';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import Camada from '@/components/ui/Camada';
import Visor from '@/components/ui/Visor';
import SelectFolha from '@/components/ui/SelectFolha';

// Gestos da foto principal: deslizar muda de foto · duplo toque guarda nos favoritos (nunca retira) · toque abre a galeria.
const CORACAO = <svg viewBox="0 0 24 24" fill="#ff3b5c" stroke="#fff" strokeWidth="1.2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;

export function GaleriaProduto({ imagens, nome }) {
  const [i, setI] = useState(0), [ver, setVer] = useState(false), [coracao, setCoracao] = useState(0);
  const inicio = useRef(null), deslizou = useRef(0), toque = useRef(0), espera = useRef(null), fila = useRef(null);
  useEffect(() => () => clearTimeout(espera.current), []);
  useEffect(() => { if (!coracao) return undefined; const t = setTimeout(() => setCoracao(0), 900); return () => clearTimeout(t); }, [coracao]);
  useEffect(() => { // a miniatura activa fica centrada na fila
    const caixa = fila.current, t = caixa?.children[i];
    if (t && caixa.scrollWidth > caixa.clientWidth) caixa.scrollTo({ left: Math.max(0, caixa.scrollLeft + (t.getBoundingClientRect().left - caixa.getBoundingClientRect().left) - (caixa.clientWidth - t.offsetWidth) / 2), behavior: 'smooth' });
  }, [i]);
  const url = imagens[i]?.url;
  function passar(e) {
    const o = inicio.current; inicio.current = null; if (!o || imagens.length < 2) return;
    const dx = e.changedTouches[0].clientX - o.x, dy = e.changedTouches[0].clientY - o.y;
    if (Math.abs(dx) <= 45 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    deslizou.current = Date.now(); clearTimeout(espera.current); toque.current = 0;
    const j = Math.max(0, Math.min(imagens.length - 1, i + (dx < 0 ? 1 : -1)));
    if (j !== i) { setI(j); haptico(); }
  }
  function tocarFoto() {
    if (!url || Date.now() - deslizou.current < 500) return;
    const fav = document.querySelector('[data-fav-produto]'), agora = Date.now();
    if (!fav) return setVer(true);
    if (toque.current && agora - toque.current < 300) {
      clearTimeout(espera.current); toque.current = 0;
      if (fav.getAttribute('aria-pressed') !== 'true') fav.click();
      return setCoracao((n) => n + 1);
    }
    toque.current = agora; clearTimeout(espera.current);
    espera.current = setTimeout(() => { toque.current = 0; setVer(true); }, 300);
  }
  return (
    <div>
      <div className="pd-main-img loaded" id="main-img-wrap" style={{ touchAction: 'pan-y' }} onTouchStart={(e) => { inicio.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }} onTouchEnd={passar} onClick={tocarFoto}>
        {url ? <img id="main-img" className="loaded" src={cld(url, 800)} alt={nome} fetchPriority="high" decoding="async" /> : <span style={{ color: 'var(--t4)', fontSize: 13 }}>Sem imagem</span>}
        {coracao ? <div key={coracao} className="pd-heart-pop">{CORACAO}</div> : null}
      </div>
      {ver && <Visor imagens={imagens.map((m) => m.url)} inicio={i} nome={nome} aoMudar={setI} fechar={() => setVer(false)} />}
      {imagens.length > 1 && (
        <div className="pd-thumbs" ref={fila}>{imagens.map((m, k) => <button type="button" key={k} className={`pd-thumb${k === i ? ' on' : ''}`} style={{ padding: 0 }} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}><img loading="lazy" decoding="async" src={cld(m.url, 160)} alt="" /></button>)}</div>
      )}
    </div>
  );
}

export function DescricaoProduto({ texto }) {
  const longa = texto.length > 220;
  const [aberta, setAberta] = useState(false);
  return (
    <div style={{ fontSize: 14, color: 'var(--t2)', lineHeight: 1.75, marginBottom: 16 }}>
      <p id="pd-desc" className={`ig-desc${longa && !aberta ? ' truncated' : ''}`} style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{texto}</p>
      {longa && <button type="button" className="ig-desc-more" onClick={() => setAberta((a) => !a)}>{aberta ? 'Ver menos' : 'Ver mais'}</button>}
    </div>
  );
}

const MOTIVOS = ['Produto falso/enganoso', 'Produto ilegal', 'Imagens inadequadas', 'Preço fraudulento', 'Outro'];
export function DenunciarProduto({ productId, sellerId }) {
  const { user, logado } = useSession(); const router = useRouter();
  const [aberto, setAberto] = useState(false), [motivo, setMotivo] = useState(MOTIVOS[0]), [desc, setDesc] = useState(''), [busy, setBusy] = useState(false);
  if (user && user.id === sellerId) return null;
  async function enviar() {
    if (!desc.trim()) return avisar('Descreva o problema.', 'warn');
    if (busy) return; setBusy(true);
    try { await request('POST', '/reports', { body: { type: 'PRODUCT', targetId: productId, reason: motivo, description: desc.trim() } }); setAberto(false); setDesc(''); avisar('Denúncia enviada.', 'ok'); }
    catch (e) { avisar(e?.message || 'Não foi possível enviar.', 'err'); }
    setBusy(false);
  }
  return (
    <>
      <button type="button" className="btn btn-ghost btn-xs" style={{ marginTop: 10, color: 'var(--r-500)' }} onClick={() => (logado ? setAberto(true) : router.push('/entrar'))}>
        <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg> Denunciar produto
      </button>
      {aberto && (
        <Camada variante="sheet" titulo="Denunciar produto" fechar={() => setAberto(false)}>
          <div className="fg"><label htmlFor="rp-r">Motivo</label><SelectFolha id="rp-r" titulo="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</SelectFolha></div>
          <div className="fg"><label htmlFor="rp-d">Descrição</label><textarea id="rp-d" rows={3} maxLength={500} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descreva o problema..." /></div>
          <button type="button" className="btn btn-danger btn-block" disabled={busy} onClick={enviar}>Enviar</button>
        </Camada>
      )}
    </>
  );
}

// O cabeçalho mostra o nome do produto (como no vanilla): avisa o Topbar.
export function NomeNaBarra({ nome }) {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('sk:titulo', { detail: nome }));
    return () => { window.dispatchEvent(new CustomEvent('sk:titulo', { detail: '' })); };
  }, [nome]);
  return null;
}
