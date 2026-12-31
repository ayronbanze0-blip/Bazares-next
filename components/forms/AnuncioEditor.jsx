'use client';
import { BotaoPrevia } from '@/components/criacao/TopoCriar';
import PublicarComo from '@/components/business/PublicarComo';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { comprimir } from '@/lib/imagem';
import { cld, mt } from '@/lib/format';
import { POST_FUNDOS, fundoPorId } from '@/lib/post-fundos';
import { comporAnuncio, parseAnuncio, textoDe } from '@/lib/anuncio-texto';
import { eliminarRascunho, guardarRascunho, lerRascunho } from '@/lib/rascunhos';
import { Erro } from '@/components/auth/Campo';
import ImagensCampo from './ImagensCampo';
import TextoComMencoes from './TextoComMencoes';
import SelectFolha from '@/components/ui/SelectFolha';
import Icone from '@/components/Icone';

const MAX_FOTOS = 20, MAX_QUICK = 2, MAX_TAGS = 10, MAX_TEXTO = 500;
const QUICK = [['Promoção', 'percent'], ['Novidade', 'sparkle'], ['Stock disponível', 'box'], ['Evento', 'clock']];
const QUICK_ROTULOS = QUICK.map((q) => q[0]);
const DIAS = [[1, '1 dia'], [3, '3 dias'], [7, '7 dias'], [0, 'Sem limite']];

// Criar (sem `id`) e editar (`id`) um post da loja — substitui o editor do vanilla (anuncio.html).
// Fotos, fundo de texto e sondagem são mutuamente exclusivos, como no vanilla. A sondagem só se define ao criar.
export default function AnuncioEditor({ id }) {
  const router = useRouter();
  const [loja, setLoja] = useState(undefined);
  const [produtos, setProdutos] = useState([]);
  const [como, setComo] = useState('pessoa');
  const { user } = useSession();
  const [texto, setTexto] = useState('');
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('soko'); if (/^\/(vagas|eventos)\?abrir=[\w-]+$/.test(s || '')) setTexto((t) => t || `\n${s}`); }, []);
  const [quick, setQuick] = useState([]);
  const [tags, setTags] = useState([]);
  const [novas, setNovas] = useState([]);
  const [existentes, setExistentes] = useState([]);
  const [fundo, setFundo] = useState(null);
  const [sond, setSond] = useState(null); // { opcoes: [], multi, dias }
  const [produtoId, setProdutoId] = useState(null);
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('produto'); if (s) setProdutoId(s); }, []); // vindo de «Serviço publicado»
  const [temSondagem, setTemSondagem] = useState(false); // edição de post que já tem sondagem
  const [custom, setCustom] = useState(''); const [novaTag, setNovaTag] = useState('');
  const [escolhe, setEscolhe] = useState(false);
  const [linhaCustom, setLinhaCustom] = useState(false); const [dica, setDica] = useState(true);
  const [rid, setRid] = useState(null);
  const [erro, setErro] = useState(''); const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false); const [ia, setIa] = useState(false);
  const unica = useRef(false);
  useEffect(() => { try { if (localStorage.getItem('bz_ann_tip_dismissed') === '1') setDica(false); } catch {} }, []);
  const fecharDica = () => { setDica(false); try { localStorage.setItem('bz_ann_tip_dismissed', '1'); } catch {} };

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        // 404 = conta sem bazar: publica na mesma, em nome próprio.
        const d = (await request('GET', '/bazars/me').catch((e) => { if (e?.status === 404) return null; throw e; }))?.data; const l = d?.bazar || (d?.bazars || [])[0] || { id: '_autor' };
        if (!vivo) return; if (!l?.id) return setLoja(null);
        if (!id && l.voz) setComo(l.voz === 'EU' ? 'pessoa' : 'bazar');
        try { const p = (await request('GET', '/products', { params: { bazarId: l.id, limit: 50 } }))?.data?.products || []; vivo && setProdutos(p); } catch {}
        if (id) {
          const a = (await request('GET', `/bazars/${encodeURIComponent(l.id)}/announcements/${encodeURIComponent(id)}`))?.data?.announcement;
          if (!a) throw new Error('Post não encontrado.');
          const p = parseAnuncio(textoDe(a));
          if (!vivo) return;
          setTexto(p.body); setQuick(p.quick); setTags(p.tags); setFundo(a.backgroundId || null); setProdutoId(a.productId || a.product?.id || null); setTemSondagem(!!a.poll);
          setExistentes((a.images || []).filter((i) => i && i.id).map((i) => ({ id: i.id, url: i.url })));
        } else {
          const dr = new URLSearchParams(window.location.search).get('draft');
          if (dr) { const r = lerRascunho('post', dr); if (r) { setTexto(r.text || ''); setQuick(r.quick || []); setTags(r.tags || []); setFundo(r.backgroundId || null); setRid(r.id); setInfo('Rascunho retomado. As fotos não ficam guardadas: volte a adicioná-las.'); } else setInfo('Esse rascunho já não existe neste aparelho.'); }
        }
        vivo && setLoja(l);
      } catch (e) { if (vivo) { setErro(e?.message || 'Não foi possível carregar.'); setLoja(null); } }
    })();
    return () => { vivo = false; };
  }, [id]);

  // Aviso ao fechar o separador/app com texto por publicar (watchUnsaved).
  const inicial = useRef(null);
  useEffect(() => { if (loja !== undefined && inicial.current === null) inicial.current = JSON.stringify([texto, existentes.length]); }, [loja]); // eslint-disable-line react-hooks/exhaustive-deps
  const sujo = inicial.current !== null && (novas.length > 0 || JSON.stringify([texto, existentes.length]) !== inicial.current);
  useEffect(() => {
    if (!sujo) return undefined;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sujo]);

  const temFotos = novas.length + existentes.length > 0, temSond = !!sond, produto = produtos.find((p) => p.id === produtoId);
  const primeira = useMemo(() => (novas[0] ? URL.createObjectURL(novas[0]) : existentes[0]?.url || null), [novas, existentes]);
  useEffect(() => () => { if (primeira && primeira.startsWith('blob:')) URL.revokeObjectURL(primeira); }, [primeira]);

  const alternarQuick = (t) => setQuick((q) => (q.includes(t) ? q.filter((x) => x !== t) : q.length >= MAX_QUICK ? (setErro(`Máximo de ${MAX_QUICK} etiquetas por post.`), q) : [...q, t]));
  const addCustom = () => { const v = custom.trim(); if (!v) return; if (quick.length >= MAX_QUICK) return setErro(`Máximo de ${MAX_QUICK} etiquetas por post.`); if (!quick.includes(v)) setQuick([...quick, v]); setCustom(''); setLinhaCustom(false); };
  const addTag = () => { const v = novaTag.trim().replace(/^#/, '').replace(/\s+/g, ''); if (v && !tags.includes(v) && tags.length < MAX_TAGS) setTags([...tags, v]); setNovaTag(''); };
  const setOp = (i, v) => setSond((s) => ({ ...s, opcoes: s.opcoes.map((o, k) => (k === i ? v : o)) }));

  async function gerarIA() {
    setIa(true); setErro('');
    try { const c = (await request('POST', '/ai/generate-caption', { body: { kind: 'ANNOUNCEMENT' } }))?.data?.caption; if (c) { setTexto(String(c).slice(0, MAX_TEXTO)); setInfo('Texto gerado — reveja antes de publicar.'); } }
    catch (e) { setErro((e?.message || 'Não foi possível gerar o texto.') + (/premium/i.test(`${e?.code} ${e?.message}`) ? ' (ver Premium)' : '')); } finally { setIa(false); }
  }
  function rascunho() {
    if (!texto.trim()) return setErro('Escreva o texto para guardar o rascunho.');
    const n = guardarRascunho('post', { text: texto, quick, tags, backgroundId: temFotos || temSond ? null : fundo, imageCount: novas.length }, rid ?? undefined);
    if (n == null) return setErro('Não foi possível guardar o rascunho neste aparelho.');
    setRid(n); setErro(''); setInfo('Rascunho guardado. As fotos não ficam guardadas: adicione-as quando continuar.');
  }

  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return;
    const corpo = texto.trim(), ops = (sond?.opcoes || []).map((o) => o.trim()).filter(Boolean);
    if (corpo.length < 3) return setErro('Escreva algo para publicar.');
    if (sond && ops.length < 2) return setErro('Preencha pelo menos 2 opções da sondagem (ou remova-a).');
    if (ops.length && temFotos) return setErro('Uma sondagem não pode ter fotos — escolha só uma das duas.');
    setErro(''); setBusy(true); unica.current = true;
    try {
      const fd = new FormData();
      if (!id) fd.append('publishAs', como);
      fd.append('text', comporAnuncio({ quick, body: corpo, tags }));
      fd.append('productId', produtoId || '');
      fd.append('backgroundId', !temFotos && !ops.length && fundo ? fundo : '');
      if (!id && ops.length) fd.append('poll', JSON.stringify({ options: ops, allowMultiple: !!sond.multi, durationDays: sond.dias }));
      if (id) fd.append('keepImageIds', JSON.stringify(existentes.map((i) => i.id)));
      for (const f of novas) fd.append('images', await comprimir(f));
      const r = id ? await request('PUT', `/bazars/${encodeURIComponent(loja.id)}/announcements/${encodeURIComponent(id)}`, { body: fd }) : await request('POST', `/bazars/${encodeURIComponent(loja.id)}/announcements`, { body: fd });
      if (rid != null) eliminarRascunho('post', rid);
      const falhas = r?.data?.imageUploadErrors?.length || 0;
      if (falhas) window.alert(`Post ${id ? 'actualizado' : 'publicado'}, mas ${falhas === 1 ? 'a foto não foi aceite' : falhas + ' fotos não foram aceites'}. Adicione-as de novo em Editar.`);
      router.replace('/anuncios');
    } catch (er) { unica.current = false; setBusy(false); setErro(er?.message || 'Não foi possível guardar o post.'); }
  }

  const Cab = () => (
    <header className="hm-head hm-head--row">
      <div className="hm-head-main"><h1>{id ? 'Editar Post' : 'Criar Post'}</h1><p>Uma publicação no feed — texto, várias fotos e etiquetas, para os seus seguidores verem</p></div>
      {!id && <Link className="btn btn-ghost btn-sm hm-head-act" href="/rascunhos"><Icone n="folder" s={14} w={2} /> Rascunhos</Link>}
    </header>
  );
  if (loja === undefined) return <><Cab /><div className="empty" aria-busy="true">A carregar…</div></>;
  if (!loja) return erro ? <Erro msg={erro} /> : <div className="card" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center', padding: 36 }}><h3 className="u-mb-8">Ainda sem Bazar</h3><p className="u-mb-20">Crie o seu Bazar primeiro para poder publicar posts.</p><Link className="btn btn-primary" href="/meu-bazar">Criar o meu Bazar</Link></div>;

  const bg = !temFotos && !sond && fundo ? fundoPorId(fundo) : null;
  const textoPv = texto.trim();
  const nFotos = novas.length + existentes.length;
  const Sec = ({ n, t, h }) => <><div className="form-sec-label"><b>{n}</b> {t}</div>{h && <p className="form-sec-hint">{h}</p>}</>;
  const Xis = () => <svg className="ico-inline" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>;
  const extra = quick.filter((t) => !QUICK_ROTULOS.includes(t));
  return (
    <>
      <Cab />
      {dica && (
        <div className="ann-tip" style={{ maxWidth: 920, margin: '0 auto 18px' }}>
          <span className="ico"><Icone n="bulb" s={18} w={1.8} /></span>
          <div className="u-flex1"><strong>Dica rápida</strong><p>Diga o que há de novo, o preço e como comprar.</p></div>
          <button type="button" className="ann-tip-x" onClick={fecharDica} aria-label="Fechar"><Icone n="close" s={15} w={2} /></button>
        </div>
      )}
      <div className="ann-wrap">
        <div>
          <BotaoPrevia /><div className="ann-stage" aria-label="Pré-visualização">
            <div className="ann-preview-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '11px 12px' }}>
                <div className="u-flex1-min0">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <strong style={{ fontSize: 13 }}>{como === 'pessoa' ? user?.name || 'Eu' : loja.name}</strong>
                    {loja.seller?.isPremium && <span style={{ color: 'var(--a-500)', display: 'inline-flex' }}><Icone n="star" s={11} w={0} style={{ fill: 'currentColor' }} /></span>}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--t4)' }}>agora mesmo</div>
                </div>
              </div>
              <div className="ann-pv-media">
                {primeira ? <img src={primeira} alt="" style={{ display: 'block' }} />
                  : bg ? <div className="post-bg-card" style={{ background: bg.css, minHeight: 140, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 22px', textAlign: 'center' }}><p style={{ color: '#fff', fontWeight: 700, fontSize: 'clamp(18px,5vw,26px)', lineHeight: 1.35, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0, textShadow: '0 1px 3px rgba(0,0,0,.25)' }}>{textoPv || 'O que se passa na sua loja hoje?'}</p></div>
                    : <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, fontSize: 11, padding: '0 20px', textAlign: 'center' }}>
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.55 }}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
                      A sua foto aparece aqui
                    </span>}
                {nFotos > 1 && primeira && <div className="ann-pv-count">1/{nFotos}</div>}
                {nFotos > 1 && primeira && <div className="ann-pv-dots">{[...Array(nFotos)].map((_, i) => <span key={i} className={i === 0 ? 'on' : ''} />)}</div>}
              </div>
              <div style={{ padding: '10px 12px' }}>
                {!bg && <p style={{ fontSize: 12, color: 'var(--t2)', margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', minHeight: 16 }}>{textoPv || 'O que se passa na sua loja hoje?'}</p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>{quick.map((t) => <span key={t} className="hashtag-chip" style={{ fontSize: 11, padding: '3px 8px' }}>{t}</span>)}</div>
                {temSondagem && <p className="u-caption" style={{ margin: '6px 0 0' }}>Este post tem uma sondagem (não se altera na edição).</p>}
              </div>
            </div>
            <p className="ann-stage-hint">É assim que vai aparecer no feed</p>
          </div>
        </div>

        <form className="card" onSubmit={enviar} noValidate>
          <Erro msg={erro} />
          {info && <p className="form-sec-hint" role="status">{info}</p>}

          <Sec n={1} t="Etiqueta (máx. 2)" h="Ajuda quem segue a sua loja a perceber o contexto num relance" />
          <div className="fg">
            <label>Etiqueta rápida (opcional)</label>
            <div className="ann-quick-tags">
              {QUICK.map(([t, ic]) => <button key={t} type="button" className={'ann-qt' + (quick.includes(t) ? ' active' : '')} aria-pressed={quick.includes(t)} onClick={() => alternarQuick(t)}><Icone n={ic} s={14} w={2.2} />{t}</button>)}
              {extra.map((t) => <button key={t} type="button" className="ann-qt active" aria-pressed="true" onClick={() => alternarQuick(t)}><Icone n="pencil" s={14} w={2.2} />{t}</button>)}
              <button type="button" className="ann-qt ann-qt-custom" onClick={() => setLinhaCustom(!linhaCustom)}><Icone n="pencil" s={14} w={2.2} />Personalizar etiqueta</button>
            </div>
            <div className={'ann-custom-tag-row' + (linhaCustom ? ' open' : '')}>
              <input className="u-flex1" placeholder="A sua etiqueta..." aria-label="A sua etiqueta..." maxLength={20} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom())} />
              <button type="button" className="btn btn-tag-add btn-sm" onClick={addCustom}>Adicionar</button>
            </div>
          </div>

          <Sec n={2} t="O que se passa na sua loja hoje?" />
          <div className="fg">
            {!id && <PublicarComo valor={como} mudar={setComo} />}
            <TextoComMencoes rows={4} maxLength={MAX_TEXTO} value={texto} onChange={setTexto} placeholder="O que se passa na sua loja hoje?" aria-label="Texto do post" />
            <div className="field-counter"><span>{texto.length}</span>/{MAX_TEXTO}</div>
            <button type="button" className="btn btn-ai btn-sm" disabled={ia} onClick={gerarIA} style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}>
              <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v3M12 18v3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M3 12h3M18 12h3M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></svg>
              {ia ? 'A gerar…' : 'Gerar texto com IA'}
            </button>
          </div>

          <Sec n={3} t="Mídia (opcional)" h="A primeira foto é a que se destaca na miniatura do feed" />
          <ImagensCampo grade ficheiros={novas} onChange={setNovas} max={MAX_FOTOS} editarExistentes existentes={existentes} onRemoverExistente={(im) => setExistentes((l) => l.filter((x) => x.id !== im.id))} />

          {!temFotos && !sond && (
            <div className="fg">
              <label>Ou escolha um fundo para um post só de texto</label>
              <div className="post-bg-picker" role="group" aria-label="Fundo do post" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '6px 0' }}>
                {POST_FUNDOS.map((b) => <button key={b.id} type="button" className={'post-bg-swatch' + (fundo === b.id ? ' is-selected' : '')} aria-label={`Fundo ${b.id}`} aria-pressed={fundo === b.id} onClick={() => setFundo(fundo === b.id ? null : b.id)} style={{ width: 34, height: 34, borderRadius: 10, background: b.css, border: `2px solid ${fundo === b.id ? 'var(--a-500)' : 'transparent'}`, boxShadow: fundo === b.id ? '0 0 0 2px #fff inset' : 'none', cursor: 'pointer', padding: 0 }} />)}
              </div>
            </div>
          )}

          {!id && <Sec n={4} t="Sondagem (opcional)" h="Pergunte a quem segue a sua loja e receba respostas em tempo real" />}
          {!id && !temFotos && !fundo && (
            <div className="fg ann-poll-highlight">
              {!sond ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSond({ opcoes: ['', ''], multi: false, dias: 3 })}><Icone n="plus" s={16} w={2.4} /> Sondagem</button> : (
                <div className="ann-poll-editor">
                  {sond.opcoes.map((o, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                      <input type="text" className="u-flex1" maxLength={80} placeholder={`Opção ${i + 1}`} aria-label={`Opção ${i + 1}`} value={o} onChange={(e) => setOp(i, e.target.value)} />
                      {sond.opcoes.length > 2 && <button type="button" className="ann-thumb-rm" style={{ position: 'static' }} aria-label="Remover" onClick={() => setSond((s) => ({ ...s, opcoes: s.opcoes.filter((_, k) => k !== i) }))}><Xis /></button>}
                    </div>
                  ))}
                  {sond.opcoes.length < 4 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSond((s) => ({ ...s, opcoes: [...s.opcoes, ''] }))}><Icone n="plus" s={15} w={2.4} /> Adicionar opção</button>}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 13, marginTop: 10 }}>
                    <span>Permitir escolher mais que uma opção</span>
                    <label className="switch"><input type="checkbox" checked={sond.multi} onChange={(e) => setSond((s) => ({ ...s, multi: e.target.checked }))} /><span className="switch__track" /><span className="switch__thumb" /></label>
                  </div>
                  <div className="fg" style={{ marginTop: 8 }}>
                    <label>Duração</label>
                    <SelectFolha titulo="Duração da sondagem" value={sond.dias} onChange={(e) => setSond((s) => ({ ...s, dias: parseInt(e.target.value, 10) }))}>{DIAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectFolha>
                  </div>
                  <button type="button" className="btn-ghost" style={{ fontSize: 12, color: 'var(--danger,#c0392b)', marginTop: 6 }} onClick={() => setSond(null)}>Remover sondagem</button>
                </div>
              )}
              <p className="ann-poll-cta"><Icone n="pulse" s={15} w={2.2} /> As sondagens costumam ter mais interação do que um post normal — é uma óptima forma de conhecer os seus seguidores.</p>
            </div>
          )}

          <Sec n={id ? 4 : 5} t="Hashtags (opcional)" h="Aumente o alcance do seu post na pesquisa" />
          <div className="fg">
            <div className="field-with-icon" style={{ display: 'flex', gap: 8 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /><line x1="10" y1="3" x2="8" y2="21" /><line x1="16" y1="3" x2="14" y2="21" /></svg>
              <input className="u-flex1" placeholder="Ex: promoção, novidade" aria-label="Ex: promoção, novidade" value={novaTag} onChange={(e) => setNovaTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} />
              <button type="button" className="btn btn-tag-add btn-sm" onClick={addTag}>Adicionar</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{tags.map((t) => <span key={t} className="hashtag-chip">#{t}<button type="button" aria-label={`Remover #${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}><Xis /></button></span>)}</div>
          </div>

          <Sec n={id ? 5 : 6} t="Associar produto (opcional)" h="O produto aparece como etiqueta clicável sobre o post" />
          <div className="fg nr-product-picker">
            <div className="nr-product-chips">
              {produto && <div className="nr-product-chip"><img loading="lazy" decoding="async" src={cld(produto.images?.[0]?.url, 60)} alt="" /><div><b>{produto.name}</b><br /><span style={{ color: 'var(--b-600)', fontWeight: 700 }}>{mt(produto.price)}</span></div><button type="button" aria-label="Remover" onClick={() => setProdutoId(null)}><Xis /></button></div>}
            </div>
            {produtoId && !produto && <p className="u-caption">Produto ligado (fora dos 50 mais recentes). <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProdutoId(null)}>Remover</button></p>}
            {!produtoId && <button type="button" className="btn btn-ghost btn-sm" onClick={() => (produtos.length ? setEscolhe(!escolhe) : setErro('Ainda não tem produtos no seu Bazar.'))}><Icone n="plus" s={14} w={2.2} /> Adicionar produto</button>}
            {escolhe && !produtoId && <div className="ae-lista">{produtos.map((p) => <button key={p.id} type="button" className="nr-picker-row" onClick={() => { setProdutoId(p.id); setEscolhe(false); }}><img src={cld(p.images?.[0]?.url, 60)} alt="" width="40" height="40" /><span><b>{p.name}</b><br />{mt(p.price)}</span></button>)}</div>}
          </div>

          <div style={{ display: 'flex', gap: 9, paddingTop: 6 }}>
            <button className="btn btn-primary u-flex1" type="submit" disabled={busy}><Icone n="send" s={15} w={2.2} /> {busy ? 'A guardar…' : id ? 'Guardar alterações' : 'Publicar Post'}</button>
            <Link className="btn btn-ghost" href="/anuncios">Cancelar</Link>
          </div>
          {!id && <button className="btn btn-ghost btn-block u-mt-8" type="button" disabled={busy} onClick={rascunho}><Icone n="folder" s={15} w={2} /> Guardar rascunho</button>}
          <p className="ann-lock-note"><Icone n="lock" s={13} w={2} /> O seu post será visível para todos os visitantes do Sokofy.</p>
        </form>
      </div>
    </>
  );
}
