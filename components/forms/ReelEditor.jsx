'use client';
import { sokoDoEndereco } from '@/lib/soko';
import { BotaoPrevia } from '@/components/criacao/TopoCriar';
import PublicarComo from '@/components/business/PublicarComo';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { comprimir, validarImagem } from '@/lib/imagem';
import { cld, mt } from '@/lib/format';
import { MAX_LEGENDA, MAX_TAGS, comporLegenda, lerLegenda, limparTag } from '@/lib/historia';
import { eliminarRascunho, guardarRascunho, lerRascunho } from '@/lib/rascunhos';
import { Erro } from '@/components/auth/Campo';
import Icone from '@/components/Icone';
import EditorImagem from '@/components/criacao/EditorImagem';
import EditorVideo from '@/components/criacao/EditorVideo';

export const MAX_FOTOS = 20, MAX_VIDEO_S = 60, MAX_VIDEO_MB = 60, MAX_FOTO_MB = 15, MAX_CAPA_MB = 8;
const VIDEOS = ['video/mp4', 'video/webm', 'video/quicktime'], IMAGENS = ['image/jpeg', 'image/png', 'image/webp'];
// Foto visível no carrossel a partir do scroll (puro).
export const indiceDoCarrossel = (scrollLeft, largura, total) => (!total || !largura ? 0 : Math.max(0, Math.min(total - 1, Math.round(scrollLeft / largura))));
const tamanho = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.0', '')} MB` : `${Math.round(b / 1024)} KB`);
const Foto = ({ p, n }) => { const u = cld(p?.images?.[0]?.url, 60); return u ? <img src={u} alt="" width={n} height={n} /> : <span style={{ width: n, height: n, borderRadius: 8, background: 'var(--surf2)', flex: 'none' }} aria-hidden="true" />; };

// Criar (sem `id`) e editar (`id`) um Reel — substitui newreels.html. O vídeo passa pelo EditorVideo (corte, formato, filtros, texto, música, capa)
// e só se publica o `processedVideoJobId`. Editar um reel de vídeo já publicado só muda legenda, produto, hashtags e comentários.
export default function ReelEditor({ id }) {
  const router = useRouter();
  const [loja, setLoja] = useState(undefined), [produtos, setProdutos] = useState([]), [dados, setDados] = useState(null);
  const [tipo, setTipo] = useState('video');
  const [videoFile, setVideoFile] = useState(null), [jobId, setJobId] = useState(null), [videoUrl, setVideoUrl] = useState(null), [res, setRes] = useState(null), [editorVideo, setEditorVideo] = useState(false);
  const [fotos, setFotos] = useState([]), [ci, setCi] = useState(0), [editando, setEditando] = useState(-1);
  const [capa, setCapa] = useState(null); // { file, url }
  const [como, setComo] = useState('pessoa');
  const { user } = useSession();
  const [legenda, setLegenda] = useState(''), [tags, setTags] = useState([]), [novaTag, setNovaTag] = useState('');
  useEffect(() => { const s = sokoDoEndereco(); if (s) setLegenda((t) => t || s); }, []);
  const [produtoId, setProdutoId] = useState(null), [escolhe, setEscolhe] = useState(false), [comentarios, setComentarios] = useState(true);
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('produto'); if (s) setProdutoId(s); }, []); // vindo de «Serviço publicado»
  const [rid, setRid] = useState(null), [erro, setErro] = useState(''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false), [passo, setPasso] = useState(''), [ia, setIa] = useState(false);
  const unica = useRef(false), cont = useRef(0), emUso = useRef({ fotos: [], capa: null }), videoIn = useRef(null), fotoIn = useRef(null), capaIn = useRef(null), pista = useRef(null);
  emUso.current = { fotos, capa };
  useEffect(() => () => { emUso.current.fotos.forEach((f) => f.kind === 'new' && URL.revokeObjectURL(f.url)); if (emUso.current.capa) URL.revokeObjectURL(emUso.current.capa.url); }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        // 404 = conta sem bazar: publica na mesma, em nome próprio.
        const d = (await request('GET', '/bazars/me').catch((e) => { if (e?.status === 404) return null; throw e; }))?.data; const l = d?.bazar || (d?.bazars || [])[0] || { id: '_autor' };
        if (!vivo) return; if (!l?.id) return setLoja(null);
        try { const p = (await request('GET', '/products', { params: { bazarId: l.id, limit: 50 } }))?.data?.products || []; vivo && setProdutos(p); } catch {}
        if (id) {
          const r = (await request('GET', `/bazars/${encodeURIComponent(l.id)}/reels/${encodeURIComponent(id)}`))?.data?.reel;
          if (!r) throw new Error('Reel não encontrado.');
          const p = lerLegenda(r.text); if (!vivo) return;
          setDados(r); setLegenda(p.caption); setTags(p.tags); setProdutoId(r.productId || r.product?.id || null); setComentarios(r.allowComments !== false);
          if (r.videoUrl) { setTipo('video'); setVideoUrl(r.videoUrl); } else {
            setTipo('photo');
            const ims = r.images?.length ? r.images.map((im) => ({ k: ++cont.current, kind: 'existing', id: im.id, url: im.url })) : r.imageUrl ? [{ k: ++cont.current, kind: 'existing', id: null, url: r.imageUrl }] : [];
            setFotos(ims);
          }
        } else {
          const dr = new URLSearchParams(window.location.search).get('draft');
          if (dr) { const r = lerRascunho('reel', dr); if (r) { setLegenda(String(r.caption || '').slice(0, MAX_LEGENDA)); setTags(Array.isArray(r.tags) ? r.tags.slice(0, MAX_TAGS) : []); setProdutoId(r.linkedProductId || null); setRid(r.id); setInfo('Rascunho retomado. O vídeo ou as fotos não ficam guardados: volte a escolhê-los.'); } else setInfo('Esse rascunho já não existe neste aparelho.'); }
        }
        if (vivo && !id && l.voz) setComo(l.voz === 'EU' ? 'pessoa' : 'bazar');
        vivo && setLoja(l);
      } catch (e) { if (vivo) { setErro(e?.message || 'Não foi possível carregar.'); setLoja(null); } }
    })();
    return () => { vivo = false; };
  }, [id]);

  const produto = produtos.find((p) => p.id === produtoId), temVideoAtual = !!(id && dados?.videoUrl);

  // ── Vídeo ──
  function escolherVideo(f) {
    if (!f) return;
    if (!VIDEOS.includes(f.type)) return setErro('Formato de vídeo não suportado. Use MP4, WebM ou MOV.');
    if (f.size > MAX_VIDEO_MB * 1048576) return setErro(`O vídeo tem de ter até ${MAX_VIDEO_MB} MB.`);
    setErro(''); fotos.forEach((x) => x.kind === 'new' && URL.revokeObjectURL(x.url)); setFotos([]);
    setVideoFile(f); setJobId(null); setVideoUrl(null); setRes(null); setEditorVideo(true);
  }
  const videoPronto = (r) => { setEditorVideo(false); setJobId(r.jobId); setVideoUrl(r.resultUrl); setRes({ aspect: r.aspect || '9:16', dur: r.durationSec, tam: videoFile?.size }); setInfo('Vídeo pronto — já pode publicar.'); };
  const videoCancelado = () => { setEditorVideo(false); if (!jobId) { setVideoFile(null); setVideoUrl(null); setRes(null); } }; // se já havia resultado, mantém-no
  function escolherCapa(f) {
    if (!f) return;
    if (!IMAGENS.includes(f.type)) return setErro('Formato de imagem não suportado. Use JPG, PNG ou WebP.');
    if (f.size > MAX_CAPA_MB * 1048576) return setErro(`A capa tem de ter até ${MAX_CAPA_MB} MB.`);
    setErro(''); if (capa) URL.revokeObjectURL(capa.url); setCapa({ file: f, url: URL.createObjectURL(f) });
  }

  // ── Fotos (carrossel) ──
  async function adicionarFotos(lista) {
    const erros = [], novos = [];
    for (const f of [...lista]) {
      if (fotos.length + novos.length >= MAX_FOTOS) { erros.push(`Máximo de ${MAX_FOTOS} fotos por Reel.`); break; }
      if (!IMAGENS.includes(f.type)) { erros.push(`"${f.name}": use JPG, PNG ou WebP.`); continue; }
      if (f.size > MAX_FOTO_MB * 1048576) { erros.push(`"${f.name}" tem mais de ${MAX_FOTO_MB} MB.`); continue; }
      const m = await validarImagem(f, MAX_FOTO_MB); if (m) { erros.push(m); continue; }
      novos.push({ k: ++cont.current, kind: 'new', file: f, url: URL.createObjectURL(f) });
    }
    setErro(erros.join(' ')); if (!novos.length) return;
    setFotos([...fotos, ...novos]); setCi(fotos.length); // mostra logo a primeira foto acabada de juntar
    setTimeout(() => irPara(fotos.length, fotos.length + novos.length), 0);
  }
  function irPara(i, total = fotos.length) { const t = pista.current; if (!t || !total) return; const n = Math.max(0, Math.min(total - 1, i)); setCi(n); t.scrollTo({ left: n * t.clientWidth, behavior: 'smooth' }); }
  function removerFoto(i) { const f = fotos[i]; if (f?.kind === 'new') URL.revokeObjectURL(f.url); const resto = fotos.filter((_, k) => k !== i); setFotos(resto); setCi((c) => Math.max(0, Math.min(c, resto.length - 1))); }
  function fotoEditada(novo) {
    const i = editando; setEditando(-1); if (i < 0 || !fotos[i]) return; const f = fotos[i];
    if (f.kind === 'new') URL.revokeObjectURL(f.url);
    setFotos(fotos.map((x, k) => (k === i ? { k: x.k, kind: 'new', file: novo, url: URL.createObjectURL(novo) } : x))); // uma foto já publicada editada entra como nova e a antiga sai
  }

  const addTag = (v) => { const t = limparTag(v); if (t && !tags.includes(t) && tags.length < MAX_TAGS) setTags([...tags, t]); setNovaTag(''); };
  async function gerarIA() {
    setIa(true); setErro('');
    try { const c = (await request('POST', '/ai/generate-caption', { body: { kind: 'REEL' } }))?.data?.caption; if (c) { setLegenda(String(c).slice(0, MAX_LEGENDA)); setInfo('Legenda gerada — reveja antes de publicar.'); } }
    catch (e) { setErro((e?.message || 'Não foi possível gerar a legenda.') + (/premium/i.test(`${e?.code} ${e?.message}`) ? ' (ver Premium)' : '')); } finally { setIa(false); }
  }
  function rascunho() {
    const n = guardarRascunho('reel', { caption: legenda, tags, linkedProductId: produtoId }, rid ?? undefined);
    if (n == null) return setErro('Não foi possível guardar o rascunho neste aparelho.');
    setRid(n); setErro(''); setInfo('Rascunho guardado. O vídeo ou as fotos não ficam guardados: volte a escolhê-los quando continuar.');
  }

  async function guardarEdicao() {
    const fd = new FormData(); fd.append('text', comporLegenda(legenda, tags)); fd.append('productId', produtoId || ''); fd.append('allowComments', comentarios ? '1' : '0');
    fd.append('publishAs', como);
    if (!temVideoAtual) {
      if (!fotos.length) throw new Error('Este Reel precisa de pelo menos uma foto.');
      const novas = fotos.filter((f) => f.kind === 'new'), mantidas = fotos.filter((f) => f.kind === 'existing');
      if (dados?.images?.length) fd.append('keepImageIds', JSON.stringify(mantidas.filter((f) => f.id).map((f) => f.id))); // mesmo padrão dos anúncios
      else if (mantidas.length && novas.length) throw new Error('Para adicionar mais fotos a este Reel, remova primeiro a foto actual e escolha todas de novo.');
      for (const f of novas) fd.append('images', await comprimir(f.file));
    }
    setPasso('A enviar…'); await request('PUT', `/bazars/${encodeURIComponent(loja.id)}/reels/${encodeURIComponent(id)}`, { body: fd });
  }
  async function publicarNovo() {
    const texto = comporLegenda(legenda, tags), fd = new FormData();
    if (tipo === 'video') { fd.append('processedVideoJobId', jobId); if (capa) fd.append('cover', capa.file); }
    else { let n = 0; for (const f of fotos) { setPasso(`A preparar imagem ${++n} de ${fotos.length}…`); fd.append('images', await comprimir(f.file)); } }
    if (texto) fd.append('text', texto); if (produtoId) fd.append('productId', produtoId); fd.append('allowComments', comentarios ? '1' : '0');
    setPasso('A publicar o reel…'); await request('POST', `/bazars/${encodeURIComponent(loja.id)}/reels`, { body: fd, timeout: 120000 });
  }
  async function enviar(e) {
    e.preventDefault(); if (busy || unica.current) return;
    if (!id) {
      if (tipo === 'video' && !videoFile) return setErro('Escolha um vídeo primeiro.');
      if (tipo === 'video' && !jobId) return setErro('Aguarde o vídeo terminar de ser processado antes de publicar.');
      if (tipo === 'photo' && !fotos.length) return setErro('Escolha pelo menos uma foto.');
    }
    setErro(''); setBusy(true); unica.current = true;
    try { if (id) await guardarEdicao(); else { await publicarNovo(); if (rid != null) eliminarRascunho('reel', rid); } router.replace(id ? '/meu-feed' : '/'); }
    catch (er) { unica.current = false; setBusy(false); setPasso(''); setErro(er?.message || 'Não foi possível guardar o Reel.'); }
  }

  if (loja === undefined) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (!loja) return erro ? <Erro msg={erro} /> : <div className="empty"><h3>Ainda sem Bazar</h3><p>Crie o seu Bazar primeiro para poder publicar Reels.</p><Link className="btn btn-primary btn-sm" href="/meu-bazar">Criar o meu Bazar</Link></div>;

  const Sec = ({ n, t, h }) => <div className="form-sec-label" style={{ marginTop: 18 }}><b>{n}</b> {t}{h && <small style={{ display: 'block', fontWeight: 400, color: 'var(--t3)' }}>{h}</small>}</div>;
  const f0 = fotos[0];
  return (
    <form onSubmit={enviar} noValidate>
      <Erro msg={erro} />
      {info && <p className="nx-sub" role="status">{info}</p>}
      <div className="nr-wrap">
        <div>
          <BotaoPrevia /><div className="nr-stage"><div className="nr-phone">
            <div className="nr-phone-notch" />
            <div className="nr-phone-media">
              {tipo === 'video' && videoUrl ? <video key={videoUrl} src={videoUrl} autoPlay muted loop playsInline />
                : tipo === 'photo' && f0 ? <><img src={f0.kind === 'new' ? f0.url : cld(f0.url, 600)} alt="" />{fotos.length > 1 && <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>{fotos.length}</span>}</>
                  : <span>{videoFile && !jobId ? 'A preparar o vídeo…' : tipo === 'photo' ? 'A sua foto aparece aqui' : 'O seu vídeo aparece aqui'}</span>}
            </div>
            <div className="nr-phone-info"><b>{como === 'pessoa' ? user?.name || 'Eu' : loja.name}</b><span>{legenda}</span></div>
            <div className="nr-phone-actions"><Icone n="heart" s={22} /><Icone n="chat" s={21} /><Icone n="share" s={20} /></div>
          </div></div>
          <p className="nr-stage-hint">Pré-visualização em tempo real</p>
        </div>

        <div className="card">
          <Sec n={1} t="Vídeo ou foto" h="O conteúdo principal do seu Reel — escolha, corte e defina a capa" />
          <div style={{ display: 'flex', gap: 6, background: 'var(--surf2)', padding: 4, borderRadius: 'var(--pill)', marginBottom: 16 }} role="tablist" aria-label="Tipo de Reel">
            {[['video', 'Vídeo', 'video'], ['photo', 'Foto', 'image']].map(([k, t, ico]) => <button key={k} type="button" role="tab" aria-selected={tipo === k} className={'btn btn-sm' + (tipo === k ? '' : ' btn-ghost')} style={{ flex: 1, borderRadius: 'var(--pill)' }} disabled={!!id} onClick={() => setTipo(k)}><Icone n={ico} s={15} w={2} /> {t}</button>)}
          </div>

          {tipo === 'video' && (temVideoAtual ? (
            <div className="nr-file-card"><div className="nr-file-thumb"><video src={dados.videoUrl} muted playsInline /></div>
              <div className="nr-file-meta"><div className="name"><Icone n="checkCircle" s={15} w={2.2} /> <span>Vídeo actual</span></div><p style={{ fontSize: 12, color: 'var(--t4)', marginTop: 6, lineHeight: 1.5 }}>Para trocar o vídeo em si, apague este Reel e publique um novo — aqui só dá para mudar a legenda, o produto associado, as hashtags e os comentários.</p></div></div>
          ) : (<>
            {!videoFile ? (
              <div className="imgup-drop nr-drop" onClick={() => videoIn.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); escolherVideo(e.dataTransfer?.files?.[0]); }}>
                <div className="ico"><Icone n="video" s={30} w={1.6} /></div><div><strong>Toque para escolher um vídeo</strong> ou arraste aqui</div><small>Até {MAX_VIDEO_S}s e {MAX_VIDEO_MB} MB — vertical funciona melhor</small>
              </div>
            ) : (<>
              <div className="nr-file-card"><div className="nr-file-thumb">{videoUrl && <video src={videoUrl} muted playsInline />}</div>
                <div className="nr-file-meta"><div className="name"><Icone n="checkCircle" s={15} w={2.2} /> <span>{videoFile.name}</span></div>
                  {res && <div className="nr-file-tags"><span className="nr-file-tag">{res.aspect}</span>{res.dur ? <span className="nr-file-tag">{Math.round(res.dur)}s</span> : null}<span className="nr-file-tag">{tamanho(res.tam || 0)}</span></div>}</div></div>
              {jobId && <div className="nr-quality-ok"><span className="ico"><Icone n="checkCircle" s={16} w={2} /></span><div><strong>Vídeo processado</strong><span>Pronto para publicar como Reel.</span></div></div>}
              <div className="nr-file-actions">
                <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditorVideo(true)}><Icone n="edit" s={14} w={2} /> Editar / Cortar</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => videoIn.current?.click()}><Icone n="refresh" s={14} w={2} /> Substituir vídeo</button>
              </div>
            </>)}
            <input ref={videoIn} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => { escolherVideo(e.target.files?.[0]); e.target.value = ''; }} />
            {jobId && (
              <div className="fg" style={{ marginTop: 18 }}>
                <label>Capa do Reel</label><p className="form-sec-hint" style={{ margin: '-4px 0 10px' }}>Por omissão é a que escolheu no editor; pode carregar outra imagem.</p>
                <div className="nr-cover-row">
                  <div className="nr-cover-thumb" onClick={() => capaIn.current?.click()}>{capa ? <img src={capa.url} alt="Capa escolhida" /> : <video src={videoUrl} muted playsInline />}<span className="edit-badge"><Icone n="edit" s={12} w={2.4} /></span></div>
                  <div className="nr-cover-upload" role="button" tabIndex={0} onClick={() => capaIn.current?.click()}><Icone n="image" s={18} w={1.8} /> Carregar capa</div>
                </div>
                <input ref={capaIn} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { escolherCapa(e.target.files?.[0]); e.target.value = ''; }} />
              </div>
            )}
          </>))}

          {tipo === 'photo' && (<>
            <div className="nr-car">
              <div className="nr-car-main">
                {!fotos.length && <div className="nr-car-empty" role="button" tabIndex={0} onClick={() => fotoIn.current?.click()}><Icone n="plus" s={30} w={2.2} /><span>Adicionar fotos</span><small>Até {MAX_FOTOS} fotos num só Reel</small></div>}
                {fotos.length > 0 && <>
                  <div className="nr-car-track" ref={pista} onScroll={(e) => { const i = indiceDoCarrossel(e.currentTarget.scrollLeft, e.currentTarget.clientWidth, fotos.length); if (i !== ci) setCi(i); }}>
                    {fotos.map((f, i) => <div key={f.k} className="nr-car-slide"><div className="nr-car-bg" style={{ backgroundImage: `url("${f.kind === 'new' ? f.url : cld(f.url, 600)}")` }} /><img decoding="async" src={f.kind === 'new' ? f.url : cld(f.url, 900)} alt={`Foto ${i + 1} de ${fotos.length}`} /></div>)}
                  </div>
                  <span className="nr-car-count">{ci + 1}/{fotos.length}</span>
                  {ci === 0 && <span className="nr-car-cover">CAPA</span>}
                  <button type="button" className="nr-car-rm" aria-label="Remover esta foto" onClick={() => removerFoto(ci)}><Icone n="close" s={17} w={2.6} /></button>
                  <button type="button" className="nr-car-rm" aria-label="Editar esta foto" style={{ right: 'auto', left: 10 }} onClick={() => setEditando(ci)}><Icone n="edit" s={16} w={2.2} /></button>
                </>}
              </div>
              <div className="nr-car-thumbs">
                {fotos.map((f, i) => <button key={f.k} type="button" className={'nr-car-thumb' + (i === ci ? ' on' : '')} aria-label={`Foto ${i + 1} de ${fotos.length}`} onClick={() => irPara(i)}><img src={f.kind === 'new' ? f.url : cld(f.url, 120)} alt="" loading="lazy" decoding="async" /></button>)}
                {fotos.length > 0 && fotos.length < MAX_FOTOS && <button type="button" className="nr-car-add" aria-label="Adicionar fotos" onClick={() => fotoIn.current?.click()}><Icone n="plus" s={20} w={2.4} /></button>}
              </div>
            </div>
            <input ref={fotoIn} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { adicionarFotos(e.target.files); e.target.value = ''; }} />
            <div className="nr-car-hint"><Icone n="image" s={15} w={2} /> Até {MAX_FOTOS} fotos — deslize para ver; a 1.ª é a capa e várias fotos ficam num Reel deslizável</div>
          </>)}

          <Sec n={2} t="Legenda" />
          <div className="fg" style={{ marginTop: 0 }}>
            <PublicarComo valor={como} mudar={setComo} />
            <textarea className="input" rows={2} maxLength={MAX_LEGENDA} value={legenda} onChange={(e) => setLegenda(e.target.value)} placeholder="Escreva algo sobre este Reel…" aria-label="Legenda do Reel" />
            <div className={'field-counter' + (legenda.length >= MAX_LEGENDA ? ' field-counter--full' : legenda.length >= 400 ? ' field-counter--near' : '')}>{legenda.length}/{MAX_LEGENDA}</div>
            <button type="button" className="btn btn-ai btn-sm" disabled={ia} onClick={gerarIA} style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}><Icone n="sparkle" s={14} w={2} /> {ia ? 'A gerar…' : 'Gerar legenda com IA'}</button>
          </div>

          <Sec n={3} t="Associar produto (opcional)" h="O produto aparece como etiqueta clicável sobre o Reel" />
          {produto ? (
            <div className="nr-product-chip ae-prod"><Foto p={produto} n={44} /><div><b>{produto.name}</b><br /><span>{mt(produto.price)}</span></div><button type="button" aria-label="Remover produto" onClick={() => setProdutoId(null)}>✕</button></div>
          ) : produtoId ? <p className="u-caption">Produto ligado (fora dos 50 mais recentes). <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProdutoId(null)}>Remover</button></p>
            : <button type="button" className="btn btn-ghost btn-sm" onClick={() => (produtos.length ? setEscolhe(!escolhe) : setErro('Ainda não tem produtos no seu Bazar.'))}>+ Adicionar produto</button>}
          {escolhe && !produtoId && <div className="ae-lista">{produtos.map((p) => <button key={p.id} type="button" className="nr-picker-row" onClick={() => { setProdutoId(p.id); setEscolhe(false); }}><Foto p={p} n={40} /><span><b>{p.name}</b><br />{mt(p.price)}</span></button>)}</div>}

          <Sec n={4} t="Hashtags (opcional)" />
          <div className="ae-linha"><input className="input" placeholder="Ex.: promoção" aria-label="Ex.: promoção" value={novaTag} onChange={(e) => setNovaTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag(novaTag))} /><button type="button" className="btn btn-ghost btn-sm" onClick={() => addTag(novaTag)}>Adicionar</button></div>
          <div className="ae-chips">{tags.map((t) => <span key={t} className="hashtag-chip">#{t}<button type="button" aria-label={`Remover #${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}>✕</button></span>)}</div>

          <Sec n={5} t="Comentários" />
          <div className="fg" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 11, background: 'var(--surf2)', borderRadius: 'var(--r)' }}>
            <div><div className="u-label-sm">Permitir comentários</div><div className="u-meta">Desligue para que ninguém possa comentar este Reel</div></div>
            <label className="switch"><input type="checkbox" checked={comentarios} onChange={(e) => setComentarios(e.target.checked)} aria-label="Permitir comentários" /><span className="switch__track" /><span className="switch__thumb" /></label>
          </div>

          <p className="info-note" style={{ marginTop: 18 }}>O Reel fica visível na aba Reels e no seu perfil.</p>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}><Icone n="video" s={16} w={2.2} /> {busy ? passo || 'A guardar…' : id ? 'Guardar alterações' : 'Publicar Reel'}</button>
          {!id && <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={rascunho} style={{ marginTop: 8 }}><Icone n="folder" s={15} w={2} /> Guardar rascunho</button>}
          <Link className="btn btn-ghost btn-block" href={id ? '/meu-feed' : '/'} style={{ marginTop: 8 }}>Cancelar</Link>
        </div>
      </div>
      {editorVideo && videoFile && <EditorVideo file={videoFile} target="reels" maxSeconds={MAX_VIDEO_S} onConcluir={videoPronto} onCancelar={videoCancelado} />}
      {editando >= 0 && fotos[editando] && <EditorImagem fonte={fotos[editando].kind === 'new' ? fotos[editando].file : fotos[editando].url} onConcluir={fotoEditada} onCancelar={() => setEditando(-1)} />}
    </form>
  );
}
