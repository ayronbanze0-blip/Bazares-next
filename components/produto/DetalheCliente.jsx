'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import Camada from '@/components/ui/Camada';
import Visor from '@/components/ui/Visor';
import SelectFolha from '@/components/ui/SelectFolha';

export function GaleriaProduto({ imagens, nome }) {
  const [i, setI] = useState(0), [ver, setVer] = useState(false), x0 = useRef(null);
  const passar = (e) => { const d = x0.current == null ? 0 : e.changedTouches[0].clientX - x0.current; x0.current = null; if (Math.abs(d) > 50) setI((k) => Math.max(0, Math.min(imagens.length - 1, k + (d < 0 ? 1 : -1)))); };
  const url = imagens[i]?.url;
  return (
    <div>
      <div className="pd-main-img loaded" id="main-img-wrap" style={{ touchAction: 'pan-y' }} onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={passar} onClick={() => url && setVer(true)}>
        {url ? <img id="main-img" className="loaded" src={cld(url, 800)} alt={nome} fetchPriority="high" decoding="async" /> : <span style={{ color: 'var(--t4)', fontSize: 13 }}>Sem imagem</span>}
      </div>
      {ver && <Visor imagens={imagens.map((m) => m.url)} inicio={i} nome={nome} fechar={() => setVer(false)} />}
      {imagens.length > 1 && (
        <div className="pd-thumbs">{imagens.map((m, k) => <button type="button" key={k} className={`pd-thumb${k === i ? ' on' : ''}`} style={{ padding: 0 }} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}><img loading="lazy" decoding="async" src={cld(m.url, 160)} alt="" /></button>)}</div>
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
