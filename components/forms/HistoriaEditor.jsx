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
import { POST_FUNDOS, fundoPorId } from '@/lib/post-fundos';
import { FOTOS_ACEITES, MAX_FOTO_MB, MAX_LEGENDA, MAX_SLIDES, MAX_TAGS, MODELOS, POSICOES, SUGESTOES, comporLegenda, desenharSlideTexto, estadoDeRascunho, lerLegenda, limparTag, rascunhoDe } from '@/lib/historia';
import { eliminarRascunho, guardarRascunho, lerRascunho } from '@/lib/rascunhos';
import { Erro } from '@/components/auth/Campo';
import Icone from '@/components/Icone';
import EditorImagem from '@/components/criacao/EditorImagem';
import EditorVideo from '@/components/criacao/EditorVideo';

const MAX_VIDEO_S = 30, MAX_VIDEO_MB = 40;

const Foto = ({ p, n }) => { const u = cld(p?.images?.[0]?.url, 60); return u ? <img src={u} alt="" width={n} height={n} /> : <span style={{ width: n, height: n, borderRadius: 8, background: 'var(--surf2)', flex: 'none' }} aria-hidden="true" />; };
const SETAS = { top: 'M12 19V5M6 11l6-6 6 6', middle: 'M4 7h16M4 12h16M4 17h16', bottom: 'M12 5v14M18 13l-6 6-6-6' };
const TIPOS = [['photo', 'Foto', 'image'], ['video', 'Vídeo', 'video'], ['text', 'Só texto', 'type']];

// Criar (sem `id`) e editar (`id`) uma história — substitui historia.html do vanilla. O vídeo novo passa pelo EditorVideo e só se publica o
// `processedVideoJobId`; editar uma história de vídeo já publicada muda só legenda, hashtags e produto.
export default function HistoriaEditor({ id }) {
  const router = useRouter();
  const [como, setComo] = useState('pessoa');
  const { user } = useSession();
  const [loja, setLoja] = useState(undefined);
  const [produtos, setProdutos] = useState([]);
  const [tipo, setTipo] = useState('photo');
  const [slides, setSlides] = useState([]); // [{ k, file, url }]  (url pode ser blob: ou o endereço da foto já publicada)
  const [ativo, setAtivo] = useState(0);
  const [legenda, setLegenda] = useState('');
  useEffect(() => { const s = sokoDoEndereco(); if (s) setLegenda((t) => t || s); }, []);
  const [posicao, setPosicao] = useState('bottom');
  const [fundo, setFundo] = useState(1);
  const [tags, setTags] = useState([]); const [novaTag, setNovaTag] = useState('');
  const [produtoId, setProdutoId] = useState(null); const [escolhe, setEscolhe] = useState(false);
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('produto'); if (s) setProdutoId(s); }, []); // vindo de «Serviço publicado»
  const [modelos, setModelos] = useState(false);
  const [videoAtual, setVideoAtual] = useState(null);
  const [videoFile, setVideoFile] = useState(null), [jobId, setJobId] = useState(null), [videoUrl, setVideoUrl] = useState(null), [editorVideo, setEditorVideo] = useState(false);
  const videoIn = useRef(null);
  const [rid, setRid] = useState(null);
  const [editando, setEditando] = useState(-1);
  const [erro, setErro] = useState(''); const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false); const [passo, setPasso] = useState(''); const [ia, setIa] = useState(false);
  const unica = useRef(false), contador = useRef(0), emUso = useRef([]), galeria = useRef(null), camara = useRef(null);
  emUso.current = slides;
  useEffect(() => () => emUso.current.forEach((s) => s.file && URL.revokeObjectURL(s.url)), []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        // 404 = conta sem bazar: publica na mesma, em nome próprio.
        const d = (await request('GET', '/bazars/me').catch((e) => { if (e?.status === 404) return null; throw e; }))?.data; const l = d?.bazar || (d?.bazars || [])[0] || { id: '_autor' };
        if (!vivo) return; if (!l?.id) return setLoja(null);
        try { const p = (await request('GET', '/products', { params: { bazarId: l.id, limit: 50 } }))?.data?.products || []; vivo && setProdutos(p); } catch {}
        if (id) {
          const h = (await request('GET', `/stories/${encodeURIComponent(id)}`))?.data?.story;
          if (!h) throw new Error('História não encontrada.');
          const p = lerLegenda(h.text);
          if (!vivo) return;
          setLegenda(p.caption); setTags(p.tags); setProdutoId(h.productId || h.product?.id || null);
          if (h.videoUrl) { setTipo('video'); setVideoAtual(h.videoUrl); } else if (h.imageUrl) setSlides([{ k: ++contador.current, file: null, url: h.imageUrl }]);
        } else {
          const dr = new URLSearchParams(window.location.search).get('draft');
          if (dr) {
            const r = lerRascunho('historia', dr);
            if (r) { const e = estadoDeRascunho(r); setTipo(e.tipo); setLegenda(e.legenda); setTags(e.tags); setFundo(e.fundo); setPosicao(e.posicao); setRid(r.id); setInfo(r.slideCount ? 'Rascunho retomado. As fotos não ficam guardadas: volte a adicioná-las.' : 'Rascunho retomado.'); }
            else setInfo('Esse rascunho já não existe neste aparelho.');
          }
        }
        if (vivo && l.voz) setComo(l.voz === 'EU' ? 'pessoa' : 'bazar');
        vivo && setLoja(l);
      } catch (e) { if (vivo) { setErro(e?.message || 'Não foi possível carregar.'); setLoja(null); } }
    })();
    return () => { vivo = false; };
  }, [id]);

  const produto = produtos.find((p) => p.id === produtoId);
  const slide = slides[Math.min(ativo, slides.length - 1)] || null;

  async function adicionar(lista) {
    const erros = [], novos = [];
    const base = id ? 0 : slides.length; // em edição só há um registo: a foto nova substitui a actual
    for (const f of [...lista]) {
      if (base + novos.length >= (id ? 1 : MAX_SLIDES)) { if (!id) erros.push(`Máximo de ${MAX_SLIDES} fotos por história.`); break; }
      if (!FOTOS_ACEITES.includes(f.type)) { erros.push(`"${f.name}": use JPG, PNG ou WebP.`); continue; }
      if (f.size > MAX_FOTO_MB * 1048576) { erros.push(`"${f.name}" tem mais de ${MAX_FOTO_MB} MB.`); continue; }
      const m = await validarImagem(f, MAX_FOTO_MB); if (m) { erros.push(m); continue; }
      novos.push({ k: ++contador.current, file: f, url: URL.createObjectURL(f) });
    }
    setErro(erros.join(' '));
    if (!novos.length) return;
    if (id) { slides.forEach((s) => s.file && URL.revokeObjectURL(s.url)); setSlides(novos); setAtivo(0); }
    else { setSlides([...slides, ...novos]); setAtivo(slides.length + novos.length - 1); }
  }
  function remover(i) {
    const s = slides[i]; if (s?.file) URL.revokeObjectURL(s.url);
    const resto = slides.filter((_, k) => k !== i); setSlides(resto); setAtivo((a) => Math.max(0, Math.min(a >= i && a > 0 ? a - 1 : a, resto.length - 1)));
  }
  function editada(novo) {
    const i = editando; setEditando(-1); if (i < 0 || !slides[i]) return;
    if (slides[i].file) URL.revokeObjectURL(slides[i].url);
    setSlides(slides.map((s, k) => (k === i ? { k: s.k, file: novo, url: URL.createObjectURL(novo) } : s)));
  }
  function escolherVideo(f) {
    if (!f) return;
    if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(f.type)) return setErro('Formato de vídeo não suportado. Use MP4, WebM ou MOV.');
    if (f.size > MAX_VIDEO_MB * 1048576) return setErro(`O vídeo tem de ter até ${MAX_VIDEO_MB} MB.`);
    setErro(''); setVideoFile(f); setJobId(null); setVideoUrl(null); setEditorVideo(true);
  }
  const videoPronto = (r) => { setEditorVideo(false); setJobId(r.jobId); setVideoUrl(r.resultUrl); setInfo('Vídeo pronto — já pode publicar.'); };
  const videoCancelado = () => { setEditorVideo(false); if (!jobId) { setVideoFile(null); setVideoUrl(null); } }; // com resultado anterior, mantém-no
  const addTag = (v) => { const t = limparTag(v); if (t && !tags.includes(t) && tags.length < MAX_TAGS) setTags([...tags, t]); setNovaTag(''); };
  const aplicarModelo = (m) => { setLegenda(m.caption); setTags((t) => [...t, ...m.tags.filter((x) => !t.includes(x))].slice(0, MAX_TAGS)); setModelos(false); setInfo('Modelo aplicado — reveja antes de publicar.'); };

  async function gerarIA() {
    setIa(true); setErro('');
    try { const c = (await request('POST', '/ai/generate-caption', { body: { kind: 'STORY' } }))?.data?.caption; if (c) { setLegenda(String(c).slice(0, MAX_LEGENDA)); setInfo('Legenda gerada — reveja antes de publicar.'); } }
    catch (e) { setErro((e?.message || 'Não foi possível gerar a legenda.') + (/premium/i.test(`${e?.code} ${e?.message}`) ? ' (ver Premium)' : '')); } finally { setIa(false); }
  }
  function rascunho() {
    const n = guardarRascunho('historia', rascunhoDe({ tipo, legenda, tags, fundo, posicao, fotos: slides.length }), rid ?? undefined);
    if (n == null) return setErro('Não foi possível guardar o rascunho neste aparelho.');
    setRid(n); setErro(''); setInfo(slides.length ? 'Rascunho guardado. As fotos não ficam guardadas: adicione-as quando continuar.' : 'Rascunho guardado.');
  }

  async function guardarEdicao() {
    const fd = new FormData();
    fd.append('text', comporLegenda(legenda, tags));
    fd.append('productId', produtoId || '');
    // Só envia foto se o utilizador escolheu (ou editou) outra; senão a actual fica como está.
    if (!videoAtual && slides[0]?.file) fd.append('image', await comprimir(slides[0].file));
    setPasso('A guardar as alterações…');
    await request('PUT', `/stories/${encodeURIComponent(id)}`, { body: fd });
  }
  async function publicarNovas() {
    const texto = comporLegenda(legenda, tags);
    const base = (fd) => { if (texto) fd.append('text', texto); if (produtoId) fd.append('productId', produtoId); return fd; };
    const enviar = (fd) => (fd.set('publishAs', como), request('POST', `/bazars/${encodeURIComponent(loja.id)}/stories`, { body: fd }));
    if (tipo === 'video') { const fd = new FormData(); fd.append('processedVideoJobId', jobId); setPasso('A publicar a história…'); await enviar(base(fd)); return 1; }
    if (tipo === 'text') {
      const fd = new FormData(); fd.append('image', await desenharSlideTexto({ fundo, legenda, posicao }));
      setPasso('A publicar a história…'); await enviar(base(fd)); return 1;
    }
    // Um pedido por foto (o backend só aceita uma de cada vez). Se uma a meio falhar, as anteriores já ficaram publicadas.
    let feitas = 0;
    try {
      for (const s of slides) {
        setPasso(slides.length > 1 ? `A enviar foto ${feitas + 1} de ${slides.length}…` : 'A enviar…');
        const fd = new FormData(); fd.append('image', await comprimir(s.file)); await enviar(base(fd)); feitas++;
      }
    } catch (e) { e.feitas = feitas; throw e; }
    return feitas;
  }

  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return;
    if (!id) {
      if (tipo === 'photo' && !slides.length) return setErro('Escolha pelo menos uma foto.');
      if (tipo === 'text' && !legenda.trim()) return setErro('Escreva o texto da história.');
      if (tipo === 'video' && !videoFile) return setErro('Escolha um vídeo primeiro.');
      if (tipo === 'video' && !jobId) return setErro('Aguarde o vídeo terminar de ser processado antes de publicar.');
    } else if (!videoAtual && !slides.length) return setErro('A história precisa de uma foto.');
    setErro(''); setBusy(true); unica.current = true;
    try {
      if (id) { await guardarEdicao(); } else { await publicarNovas(); if (rid != null) eliminarRascunho('historia', rid); }
      router.replace('/');
    } catch (er) {
      unica.current = false; setBusy(false); setPasso('');
      const f = er?.feitas || 0;
      if (f > 0) { // as já publicadas saem da lista, para uma nova tentativa não as repetir
        slides.slice(0, f).forEach((s) => s.file && URL.revokeObjectURL(s.url)); setSlides(slides.slice(f)); setAtivo(0);
        setErro(`${f} de ${slides.length} fotos publicadas — a seguinte falhou (${er?.message || 'erro'}). Pode tentar de novo só com o resto.`);
      } else setErro(er?.message || 'Não foi possível guardar a história.');
    }
  }

  if (loja === undefined) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (!loja) return erro ? <Erro msg={erro} /> : <div className="empty"><h3>Ainda sem Bazar</h3><p>Crie o seu Bazar primeiro para poder publicar histórias.</p><Link className="btn btn-primary btn-sm" href="/meu-bazar">Criar o meu Bazar</Link></div>;

  const nSeg = tipo === 'photo' ? Math.max(slides.length, 1) : 1, seg = tipo === 'photo' ? Math.min(ativo, nSeg - 1) : 0;
  // Mesmo markup do historia.html: rótulo numerado + dica por baixo; o "feito" acende o número (form-kit).
  const temConteudo = tipo === 'photo' ? slides.length > 0 : tipo === 'video' ? !!(videoFile || videoAtual) : !!legenda.trim();
  const seccoes = [['Conteúdo', temConteudo], ['Legenda', !!legenda.trim()], ['Hashtags', tags.length > 0], ['Associar produto', !!produtoId]];
  const feitas = seccoes.filter(([, ok]) => ok).length;
  const Sec = ({ n, t, h }) => (<><div className={'form-sec-label' + (seccoes[n - 1]?.[1] ? ' fk-done' : '')}><b>{n}</b> {t}</div>{h && <p className="form-sec-hint">{h}</p>}</>);
  const vazio = (t) => <span style={{ color: 'rgba(255,255,255,.5)', fontSize: 12, textAlign: 'center', padding: '0 16px' }}>{t}</span>;
  return (
    <form onSubmit={enviar} noValidate>
      <Erro msg={erro} />
      {info && <p className="nx-sub" role="status">{info}</p>}
      <div className="hs-wrap">
        <div>
          <BotaoPrevia /><div className="hs-stage">
            <div className="hs-phone">
              <div className="hs-phone-segs">{Array.from({ length: nSeg }, (_, i) => <div key={i} className={'hs-phone-seg ' + (i < seg ? 'done' : i === seg ? 'live' : '')}><span /></div>)}</div>
              <div className="hs-phone-notch" />
              <div className="hs-phone-topinfo"><div className="hs-phone-avatar" /><b>{como === 'pessoa' ? user?.name || 'Eu' : loja.name || 'A sua loja'}</b></div>
              <div className="hs-phone-media" style={{ background: tipo === 'text' ? fundoPorId(fundo).css : '#0B1F3A' }}>
                {tipo === 'photo' && slide ? <img src={slide.file ? slide.url : cld(slide.url, 600)} alt="Pré-visualização da história" />
                  : tipo === 'video' && (videoAtual || videoUrl) ? <video key={videoAtual || videoUrl} src={videoAtual || videoUrl} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : tipo === 'photo' ? vazio('A sua foto aparece aqui') : tipo === 'video' ? vazio(videoFile ? 'A preparar o vídeo…' : 'O seu vídeo aparece aqui') : null}
              </div>
              {legenda.trim() && <div className="hs-phone-cap" style={{ color: '#fff', top: posicao === 'top' ? 30 : posicao === 'middle' ? '50%' : 'auto', bottom: posicao === 'bottom' ? 30 : 'auto', transform: posicao === 'middle' ? 'translateY(-50%)' : undefined }}>{legenda}</div>}
            </div>
            <p className="hs-stage-hint">Pré-visualização em tempo real</p>
          </div>
          {tipo === 'photo' && (
            <div className="hs-strip" role="list" aria-label="Fotos da história">
              {slides.map((s, i) => (
                <div key={s.k} role="listitem" className={'hs-slide-thumb' + (i === ativo ? ' active' : '')} onClick={() => setAtivo(i)}>
                  <img src={s.file ? s.url : cld(s.url, 120)} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" />
                  <button type="button" className="hs-slide-rm" aria-label="Remover foto" onClick={(ev) => { ev.stopPropagation(); remover(i); }}><Icone n="close" s={12} w={2.6} /></button>
                  <button type="button" className="hs-slide-ed" aria-label="Editar foto" onClick={(ev) => { ev.stopPropagation(); setEditando(i); }}><Icone n="edit" s={11} w={2.4} /></button>
                </div>
              ))}
              {!id && slides.length < MAX_SLIDES && <button type="button" className="hs-slide-add" aria-label="Adicionar fotos" onClick={() => galeria.current?.click()}><Icone n="plus" s={20} w={2} /></button>}
            </div>
          )}
        </div>

        <div className="card">
          <div className="fk-bar"><div className="fk-track" role="progressbar" aria-label="Secções preenchidas" aria-valuemin={0} aria-valuemax={4} aria-valuenow={feitas}><span className="fk-fill" style={{ width: `${feitas * 25}%` }} /></div><span className="fk-txt">{feitas} de 4 secções</span></div>
          <Sec n={1} t="Conteúdo" h="Escolha o tipo de conteúdo para a sua história" />
          <div className="hs-type-group" role="tablist" aria-label="Tipo de história">
            {TIPOS.map(([k, t, ico]) => <button key={k} type="button" role="tab" aria-selected={tipo === k} className={'hs-type-btn' + (tipo === k ? ' active' : '')} disabled={!!id} onClick={() => setTipo(k)}><Icone n={ico} s={15} w={2} /> {t}</button>)}
          </div>

          {tipo === 'photo' && (
            <div className="imgup-drop" onClick={() => galeria.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer?.files?.length) adicionar(e.dataTransfer.files); }}>
              <div className="ico"><Icone n="camera" s={26} w={2} /></div>
              <div><strong>Toque para {id ? 'trocar a foto' : 'escolher fotos'}</strong> ou arraste aqui</div>
              <small>{id ? 'Escolha uma foto para substituir a actual' : `Até ${MAX_SLIDES} fotos — cada uma vira um slide da história`}</small>
              {!id && <small style={{ fontWeight: 600, color: 'var(--t2)' }}>{slides.length}/{MAX_SLIDES} fotos</small>}
              <div className="imgup-action-row" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="imgup-action-btn" onClick={() => galeria.current?.click()}><Icone n="image" s={14} w={2} /> Selecionar</button>
                <button type="button" className="imgup-action-btn" onClick={() => galeria.current?.click()}><Icone n="image" s={14} w={2} /> Galeria</button>
                <button type="button" className="imgup-action-btn" onClick={() => camara.current?.click()}><Icone n="camera" s={14} w={2} /> Câmera</button>
                {slide && <button type="button" className="imgup-action-btn" onClick={() => setEditando(Math.min(ativo, slides.length - 1))}><Icone n="edit" s={14} w={2} /> Editar foto</button>}
                {!id && <button type="button" className="imgup-action-btn" onClick={() => setModelos(!modelos)} aria-expanded={modelos}><Icone n="sparkle" s={14} w={2} /> Modelos</button>}
              </div>
            </div>
          )}
          <input ref={galeria} type="file" accept="image/jpeg,image/png,image/webp" multiple={!id} hidden onChange={(e) => { adicionar(e.target.files); e.target.value = ''; }} />
          <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { adicionar(e.target.files); e.target.value = ''; }} />

          {tipo === 'video' && (id && videoAtual ? (
            <div className="nr-file-card">
              <div className="nr-file-thumb"><video src={videoAtual} muted playsInline /></div>
              <div className="nr-file-meta"><div className="name"><Icone n="checkCircle" s={15} w={2.2} /> <span>Vídeo actual</span></div><p style={{ fontSize: 12, color: 'var(--t4)', marginTop: 6, lineHeight: 1.5 }}>Para trocar o vídeo em si, elimine esta história e publique uma nova — aqui só dá para mudar a legenda, as hashtags e o produto.</p></div>
            </div>
          ) : (
            <>
              {!videoFile ? (
                <div className="imgup-drop" onClick={() => videoIn.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); escolherVideo(e.dataTransfer?.files?.[0]); }}>
                  <div className="ico"><Icone n="video" s={26} w={2} /></div><div><strong>Toque para escolher um vídeo</strong> ou arraste aqui</div><small>Até {MAX_VIDEO_S}s e {MAX_VIDEO_MB} MB</small>
                </div>
              ) : (
                <div className="nr-file-card"><div className="nr-file-thumb">{videoUrl && <video src={videoUrl} muted playsInline />}</div>
                  <div className="nr-file-meta"><div className="name"><Icone n={jobId ? 'checkCircle' : 'video'} s={15} w={2.2} /> <span>{videoFile.name}</span></div>
                    <p style={{ fontSize: 12, color: 'var(--t4)', marginTop: 6 }}>{jobId ? 'Vídeo processado — pronto a publicar.' : 'Ainda por processar.'}</p>
                    <div className="nr-file-actions" style={{ marginTop: 8 }}><button type="button" className="btn btn-soft btn-sm" onClick={() => setEditorVideo(true)}><Icone n="edit" s={14} w={2} /> Editar / Cortar</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => videoIn.current?.click()}><Icone n="refresh" s={14} w={2} /> Substituir</button></div></div></div>
              )}
              <input ref={videoIn} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => { escolherVideo(e.target.files?.[0]); e.target.value = ''; }} />
            </>
          ))}

          {tipo === 'text' && (<>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--t3)', margin: '0 0 8px' }}>Cor de fundo</p>
            <div className="hs-swatch-row" role="group" aria-label="Fundo da história">
              {POST_FUNDOS.map((b) => <button key={b.id} type="button" aria-label={`Fundo ${b.id}`} aria-pressed={fundo === b.id} className={'hs-swatch' + (fundo === b.id ? ' active' : '')} style={{ background: b.css }} onClick={() => setFundo(b.id)} />)}
            </div>
          </>)}

          {modelos && !id && (
            <div className="u-flex-col-g8" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              <p style={{ fontSize: 13, color: 'var(--t3)', margin: 0 }}>Escolha um ponto de partida para a legenda e as hashtags.</p>
              {MODELOS.map((m) => <button key={m.title} type="button" className="hs-tpl-card" onClick={() => aplicarModelo(m)}><b>{m.title}</b><span>{m.desc}</span></button>)}
            </div>
          )}

          <Sec n={2} t={tipo === 'text' ? 'Texto' : 'Legenda'} h={tipo === 'text' ? 'O texto aparece sobre o fundo escolhido' : 'Conte mais sobre a sua história'} />
          <div className="fg" style={{ marginTop: 0 }}>
            <textarea className="input" rows={tipo === 'text' ? 4 : 2} maxLength={MAX_LEGENDA} value={legenda} onChange={(e) => setLegenda(e.target.value)} placeholder="Escreva algo sobre esta história…" aria-label="Legenda da história" />
            <div className={'field-counter' + (legenda.length >= MAX_LEGENDA ? ' field-counter--full' : legenda.length >= 400 ? ' field-counter--near' : '')}>{legenda.length}/{MAX_LEGENDA}</div>
            <button type="button" className="btn btn-ai btn-sm" disabled={ia} onClick={gerarIA} style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}><Icone n="sparkle" s={14} w={2} /> {ia ? 'A gerar…' : 'Gerar legenda com IA'}</button>
          </div>
          <div className="fg u-mt-20" style={{ marginTop: 16 }}>
            <span className="hs-pos-label">Posição da legenda</span>
            <div className="hs-pos-group" role="group" aria-label="Posição da legenda">
              {POSICOES.map(([k, t]) => <button key={k} type="button" aria-pressed={posicao === k} className={'hs-pos-btn' + (posicao === k ? ' active' : '')} onClick={() => setPosicao(k)}><svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SETAS[k]} /></svg> {t}</button>)}
            </div>
          </div>

          <Sec n={3} t="Hashtags (opcional)" h="Aumente o alcance da sua história" />
          <div className="ae-linha"><input className="input" placeholder="Ex.: promoção, bazar, moda" aria-label="Ex.: promoção, bazar, moda" value={novaTag} onChange={(e) => setNovaTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag(novaTag))} /><button type="button" className="btn btn-ghost btn-sm" onClick={() => addTag(novaTag)}>Adicionar</button></div>
          <div className="ae-chips">{tags.map((t) => <span key={t} className="hashtag-chip">#{t}<button type="button" aria-label={`Remover #${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}>✕</button></span>)}</div>
          <div className="ae-chips" aria-label="Sugestões populares">{SUGESTOES.filter((t) => !tags.includes(t)).map((t) => <button key={t} type="button" className="tag-suggest" onClick={() => addTag(t)}>#{t}</button>)}</div>

          <Sec n={4} t="Associar produto (opcional)" h="O produto aparece como etiqueta clicável sobre a história" />
          {produto ? (
            <div className="nr-product-chip ae-prod"><Foto p={produto} n={44} /><div><b>{produto.name}</b><br /><span>{mt(produto.price)}</span></div><button type="button" aria-label="Remover produto" onClick={() => setProdutoId(null)}>✕</button></div>
          ) : produtoId ? <p className="u-caption">Produto ligado (fora dos 50 mais recentes). <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProdutoId(null)}>Remover</button></p>
            : <button type="button" className="btn btn-ghost btn-sm" onClick={() => (produtos.length ? setEscolhe(!escolhe) : setErro('Ainda não tem produtos no seu Bazar.'))}>+ Adicionar produto</button>}
          {escolhe && !produtoId && <div className="ae-lista">{produtos.map((p) => <button key={p.id} type="button" className="nr-picker-row" onClick={() => { setProdutoId(p.id); setEscolhe(false); }}><Foto p={p} n={40} /><span><b>{p.name}</b><br />{mt(p.price)}</span></button>)}</div>}

          <div className="form-sec-label"><b>5</b> Revisão</div>
          <p className="form-sec-hint">Confirme que está tudo certo antes de publicar</p>
          <div className="fk-rv">{seccoes.map(([l, ok]) => <div key={l} className="fk-rv-row"><span>{l}</span><b className={ok ? 'ok' : 'opt'}>{ok ? 'Preenchido' : 'Opcional'}</b></div>)}</div>

          <p className="info-note" style={{ marginTop: 18 }}>Fica visível durante 24 horas e depois desaparece automaticamente.</p>
          <PublicarComo valor={como} mudar={setComo} />
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}><Icone n="send" s={16} w={2.2} /> {busy ? passo || 'A guardar…' : id ? 'Guardar alterações' : 'Publicar história'}</button>
          {!id && <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={rascunho} style={{ marginTop: 8 }}><Icone n="folder" s={15} w={2} /> Guardar rascunho</button>}
          {id && <Link className="btn btn-ghost btn-block" href="/" style={{ marginTop: 8 }}>Cancelar</Link>}
        </div>
      </div>
      {editorVideo && videoFile && <EditorVideo file={videoFile} target="stories" maxSeconds={MAX_VIDEO_S} onConcluir={videoPronto} onCancelar={videoCancelado} />}
      {editando >= 0 && slides[editando] && <EditorImagem fonte={slides[editando].file || slides[editando].url} onConcluir={editada} onCancelar={() => setEditando(-1)} />}
    </form>
  );
}
