'use client';
import { useVoltar } from '@/lib/useVoltar';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { logoDaLoja } from '@/lib/format';
import { FORMATOS, desenhar, blobPng } from '@/lib/kit-marca';

const ORDEM = ['cartao', 'post', 'historia', 'capa'];
const SITE = process.env.NEXT_PUBLIC_SITE_URL || '';

export default function KitVendedor() {
  const [loja, setLoja] = useState(undefined); // undefined = a carregar · null = sem loja
  const [erro, setErro] = useState('');
  const [fmt, setFmt] = useState('post');
  const [aviso, setAviso] = useState('');
  const [imagem, setImagem] = useState(null); // URL temporário, quando o aparelho não partilha ficheiros
  useVoltar(() => setImagem(null), !!imagem);
  const cv = useRef(null), ficha = useRef(0);

  useEffect(() => {
    let vivo = true;
    request('GET', '/bazars/me').then((r) => { const d = r?.data; if (vivo) setLoja(d?.bazar || (d?.bazars || [])[0] || null); })
      .catch((e) => { if (vivo) { setErro(e?.message || 'Não foi possível carregar a sua loja.'); setLoja(null); } });
    return () => { vivo = false; };
  }, []);

  const dados = loja?.slug ? { name: loja.name, url: `${SITE || window.location.origin}/loja/${encodeURIComponent(loja.slug)}`, logo: logoDaLoja(loja) } : null;
  const pintar = useCallback(async () => {
    if (!dados || !cv.current) return;
    const eu = ++ficha.current;
    try { await desenhar(cv.current, fmt, dados); } catch { if (eu === ficha.current) setAviso('Não foi possível desenhar a imagem.'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fmt, loja]);
  useEffect(() => { pintar(); }, [pintar]);
  useEffect(() => () => { imagem && URL.revokeObjectURL(imagem); }, [imagem]);

  async function partilhar() {
    let blob; try { blob = await blobPng(cv.current); } catch { return setAviso('Não foi possível preparar a imagem. Tente novamente.'); }
    const ficheiro = new File([blob], `sokofy-${fmt}.png`, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [ficheiro] })) { await navigator.share({ files: [ficheiro], title: dados.name }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    setImagem(URL.createObjectURL(blob));
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(dados.url); setAviso('Ligação copiada.'); } catch { setAviso('Não foi possível copiar. Ligação: ' + dados.url); }
  }

  if (loja === undefined) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (erro) return <div className="empty" role="alert"><p>{erro}</p><button type="button" className="btn btn-ghost btn-sm" onClick={() => location.reload()}>Tentar de novo</button></div>;
  if (!loja?.slug) return <div className="empty"><h3>Ainda não tem uma loja</h3><p>Crie o seu Bazar para gerar o cartão e as publicações com o código QR.</p><Link className="btn btn-primary btn-sm" href="/meu-bazar">Criar a minha loja</Link></div>;

  return (
    <div>
      <div className="kv-chips" role="group" aria-label="Formato">
        {ORDEM.map((k) => <button key={k} type="button" className="kv-chip" aria-pressed={k === fmt} onClick={() => setFmt(k)}>{FORMATOS[k].label}</button>)}
      </div>
      <div className="kv-prev"><canvas ref={cv} aria-label="Pré-visualização" /></div>
      {aviso && <p className="nx-sub" role="status">{aviso}</p>}
      <div className="kv-actions">
        <button type="button" className="btn btn-primary" onClick={partilhar}>Partilhar imagem</button>
        <button type="button" className="btn btn-soft" onClick={copiar}>Copiar ligação da loja</button>
      </div>
      <p className="kv-hint">O código QR abre diretamente a sua loja. Imprima o cartão para o balcão ou partilhe a publicação e a história nas suas redes.</p>
      {imagem && (
        <div className="kv-sheet"><img src={imagem} alt="Imagem da loja" /><p>Mantenha o dedo sobre a imagem e escolha guardar ou partilhar.</p><button type="button" className="btn btn-primary btn-sm" onClick={() => setImagem(null)}>Fechar</button></div>
      )}
    </div>
  );
}
