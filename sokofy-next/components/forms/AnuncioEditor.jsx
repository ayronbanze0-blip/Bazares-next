'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { comprimir } from '@/lib/imagem';
import { cld, mt } from '@/lib/format';
import { POST_FUNDOS, fundoPorId } from '@/lib/post-fundos';
import { comporAnuncio, parseAnuncio, textoDe } from '@/lib/anuncio-texto';
import { eliminarRascunho, guardarRascunho, lerRascunho } from '@/lib/rascunhos';
import { Erro } from '@/components/auth/Campo';
import ImagensCampo from './ImagensCampo';
import TextoComMencoes from './TextoComMencoes';
import SelectFolha from '@/components/ui/SelectFolha';
import { avisar } from '@/lib/avisos';
const MAX_FOTOS = 20, MAX_QUICK = 2, MAX_TAGS = 10, MAX_TEXTO = 500;
const QUICK = ['Promoção', 'Novidade', 'Stock disponível', 'Evento'];
const DIAS = [[1, '1 dia'], [3, '3 dias'], [7, '7 dias'], [0, 'Sem limite']];

// Criar (sem `id`) e editar (`id`) um post da loja — substitui o editor do vanilla (anuncio.html).
// Fotos, fundo de texto e sondagem são mutuamente exclusivos, como no vanilla. A sondagem só se define ao criar.
export default function AnuncioEditor({ id }) {
  const router = useRouter();
  const [loja, setLoja] = useState(undefined);
  const [produtos, setProdutos] = useState([]);
  const [texto, setTexto] = useState('');
  const [quick, setQuick] = useState([]);
  const [tags, setTags] = useState([]);
  const [novas, setNovas] = useState([]);
  const [existentes, setExistentes] = useState([]);
  const [fundo, setFundo] = useState(null);
  const [sond, setSond] = useState(null); // { opcoes: [], multi, dias }
  const [produtoId, setProdutoId] = useState(null);
  const [temSondagem, setTemSondagem] = useState(false); // edição de post que já tem sondagem
  const [custom, setCustom] = useState(''); const [novaTag, setNovaTag] = useState('');
  const [escolhe, setEscolhe] = useState(false);
  const [rid, setRid] = useState(null);
  const [erro, setErro] = useState(''); const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false); const [ia, setIa] = useState(false);
  const unica = useRef(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const d = (await request('GET', '/bazars/me'))?.data; const l = d?.bazar || (d?.bazars || [])[0] || null;
        if (!vivo) return; if (!l?.id) return setLoja(null);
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

  const temFotos = novas.length + existentes.length > 0, temSond = !!sond, produto = produtos.find((p) => p.id === produtoId);
  const primeira = useMemo(() => (novas[0] ? URL.createObjectURL(novas[0]) : existentes[0]?.url || null), [novas, existentes]);
  useEffect(() => () => { if (primeira && primeira.startsWith('blob:')) URL.revokeObjectURL(primeira); }, [primeira]);

  const alternarQuick = (t) => setQuick((q) => (q.includes(t) ? q.filter((x) => x !== t) : q.length >= MAX_QUICK ? (setErro(`Máximo de ${MAX_QUICK} etiquetas por post.`), q) : [...q, t]));
  const addCustom = () => { const v = custom.trim(); if (!v) return; if (quick.length >= MAX_QUICK) return setErro(`Máximo de ${MAX_QUICK} etiquetas por post.`); if (!quick.includes(v)) setQuick([...quick, v]); setCustom(''); };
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
      fd.append('text', comporAnuncio({ quick, body: corpo, tags }));
      fd.append('productId', produtoId || '');
      fd.append('backgroundId', !temFotos && !ops.length && fundo ? fundo : '');
      if (!id && ops.length) fd.append('poll', JSON.stringify({ options: ops, allowMultiple: !!sond.multi, durationDays: sond.dias }));
      if (id) fd.append('keepImageIds', JSON.stringify(existentes.map((i) => i.id)));
      for (const f of novas) fd.append('images', await comprimir(f));
      const r = id ? await request('PUT', `/bazars/${encodeURIComponent(loja.id)}/announcements/${encodeURIComponent(id)}`, { body: fd }) : await request('POST', `/bazars/${encodeURIComponent(loja.id)}/announcements`, { body: fd });
      if (rid != null) eliminarRascunho('post', rid);
      const falhas = r?.data?.imageUploadErrors?.length || 0;
      if (falhas) avisar(`Post ${id ? 'actualizado' : 'publicado'}, mas ${falhas === 1 ? 'a foto não foi aceite' : falhas + ' fotos não foram aceites'}. Adicione-as de novo em Editar.`, 'warn');
      router.replace('/anuncios');
    } catch (er) { unica.current = false; setBusy(false); setErro(er?.message || 'Não foi possível guardar o post.'); }
  }

  if (loja === undefined) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (!loja) return erro ? <Erro msg={erro} /> : <div className="nx-empty"><h3>Ainda sem Bazar</h3><p>Crie o seu Bazar primeiro para poder publicar posts.</p><Link className="btn btn-primary btn-sm" href="/meu-bazar">Criar o meu Bazar</Link></div>;

  const bg = !temFotos && !sond && fundo ? fundoPorId(fundo) : null;
  const Sec = ({ n, t, h }) => <div className="form-sec-label" style={{ marginTop: 18 }}><b>{n}</b> {t}{h && <small style={{ display: 'block', fontWeight: 400, color: 'var(--t3)' }}>{h}</small>}</div>;
  return (
    <form onSubmit={enviar} noValidate>
      <Erro msg={erro} />
      {info && <p className="nx-sub" role="status">{info}</p>}

      <div className="ae-prev" aria-label="Pré-visualização">
        <div className="ae-prev-h"><b>{loja.name}</b><span>agora mesmo</span></div>
        {primeira ? <img src={primeira} alt="" style={{ width: '100%', display: 'block' }} />
          : bg ? <div style={{ background: bg.css, minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center' }}><p style={{ color: '#fff', fontWeight: 700, margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{texto.trim() || 'O que se passa na sua loja hoje?'}</p></div> : null}
        <div style={{ padding: '8px 12px' }}>
          {!bg && <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: texto.trim() ? 'inherit' : 'var(--t4)' }}>{texto.trim() || 'O que se passa na sua loja hoje?'}</p>}
          {quick.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>{quick.map((t) => <span key={t} className="hashtag-chip" style={{ fontSize: 11, padding: '3px 8px' }}>{t}</span>)}</div>}
          {temSond && <p className="u-caption" style={{ margin: '6px 0 0' }}>Este post tem uma sondagem (não se altera na edição).</p>}
        </div>
      </div>

      <Sec n={1} t="Etiqueta (máx. 2)" h="Ajuda quem segue a sua loja a perceber o contexto num relance" />
      <div className="ae-chips">
        {[...QUICK, ...quick.filter((t) => !QUICK.includes(t))].map((t) => <button key={t} type="button" className={'ann-qt' + (quick.includes(t) ? ' active' : '')} aria-pressed={quick.includes(t)} onClick={() => alternarQuick(t)}>{t}</button>)}
      </div>
      <div className="ae-linha"><input className="input" placeholder="A sua etiqueta…" maxLength={20} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom())} /><button type="button" className="btn btn-ghost btn-sm" onClick={addCustom}>Adicionar</button></div>

      <Sec n={2} t="O que se passa na sua loja hoje?" />
      <div className="fg">
        <TextoComMencoes className="input" rows={4} maxLength={MAX_TEXTO} value={texto} onChange={setTexto} placeholder="O que se passa na sua loja hoje? Use @ para mencionar" aria-label="Texto do post" />
        <div className="field-counter">{texto.length}/{MAX_TEXTO}</div>
        <button type="button" className="btn btn-ghost btn-sm" disabled={ia} onClick={gerarIA} style={{ width: '100%', marginTop: 6 }}>{ia ? 'A gerar…' : 'Gerar texto com IA'}</button>
      </div>

      <Sec n={3} t="Fotos (opcional)" h="A primeira foto é a que se destaca no feed. Formato recomendado: 1:1 ou 4:5" />
      <ImagensCampo ficheiros={novas} onChange={setNovas} max={MAX_FOTOS} editarExistentes existentes={existentes} onRemoverExistente={(im) => setExistentes((l) => l.filter((x) => x.id !== im.id))} />

      {!temFotos && !sond && (<>
        <Sec n="·" t="Ou um fundo para um post só de texto" />
        <div className="ae-fundos" role="group" aria-label="Fundo do post">
          {POST_FUNDOS.map((b) => <button key={b.id} type="button" aria-label={`Fundo ${b.id}`} aria-pressed={fundo === b.id} className={'ae-fundo' + (fundo === b.id ? ' on' : '')} style={{ background: b.css }} onClick={() => setFundo(fundo === b.id ? null : b.id)} />)}
        </div>
      </>)}

      {!id && !temFotos && !fundo && (<>
        <Sec n={4} t="Sondagem (opcional)" h="Pergunte a quem segue a sua loja e receba respostas em tempo real" />
        {!sond ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSond({ opcoes: ['', ''], multi: false, dias: 3 })}>+ Sondagem</button> : (
          <div className="ae-sond">
            {sond.opcoes.map((o, i) => (
              <div className="ae-linha" key={i}><input className="input" maxLength={80} placeholder={`Opção ${i + 1}`} value={o} onChange={(e) => setOp(i, e.target.value)} />{sond.opcoes.length > 2 && <button type="button" className="btn btn-ghost btn-sm" aria-label="Remover opção" onClick={() => setSond((s) => ({ ...s, opcoes: s.opcoes.filter((_, k) => k !== i) }))}>✕</button>}</div>
            ))}
            {sond.opcoes.length < 4 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSond((s) => ({ ...s, opcoes: [...s.opcoes, ''] }))}>+ Adicionar opção</button>}
            <label className="ae-linha" style={{ justifyContent: 'space-between' }}><span>Permitir escolher mais que uma opção</span><input type="checkbox" checked={sond.multi} onChange={(e) => setSond((s) => ({ ...s, multi: e.target.checked }))} /></label>
            <label className="sl-l">Duração<SelectFolha titulo="Escolha" value={sond.dias} onChange={(e) => setSond((s) => ({ ...s, dias: parseInt(e.target.value, 10) }))}>{DIAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectFolha></label>
            <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => setSond(null)}>Remover sondagem</button>
          </div>
        )}
      </>)}

      <Sec n={id ? 4 : 5} t="Hashtags (opcional)" h="Aumente o alcance do seu post na pesquisa" />
      <div className="ae-linha"><input className="input" placeholder="Ex.: promoção, novidade" value={novaTag} onChange={(e) => setNovaTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} /><button type="button" className="btn btn-ghost btn-sm" onClick={addTag}>Adicionar</button></div>
      <div className="ae-chips">{tags.map((t) => <span key={t} className="hashtag-chip">#{t}<button type="button" aria-label={`Remover #${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}>✕</button></span>)}</div>

      <Sec n={id ? 5 : 6} t="Associar produto (opcional)" h="O produto aparece como ligação sobre o post" />
      {produto ? (
        <div className="nr-product-chip ae-prod"><img src={cld(produto.images?.[0]?.url, 60)} alt="" width="44" height="44" /><div><b>{produto.name}</b><br /><span>{mt(produto.price)}</span></div><button type="button" aria-label="Remover produto" onClick={() => setProdutoId(null)}>✕</button></div>
      ) : produtoId ? <p className="u-caption">Produto ligado (fora dos 50 mais recentes). <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProdutoId(null)}>Remover</button></p>
        : <button type="button" className="btn btn-ghost btn-sm" onClick={() => (produtos.length ? setEscolhe(!escolhe) : setErro('Ainda não tem produtos no seu Bazar.'))}>+ Adicionar produto</button>}
      {escolhe && !produtoId && <div className="ae-lista">{produtos.map((p) => <button key={p.id} type="button" className="nr-picker-row" onClick={() => { setProdutoId(p.id); setEscolhe(false); }}><img src={cld(p.images?.[0]?.url, 60)} alt="" width="40" height="40" /><span><b>{p.name}</b><br />{mt(p.price)}</span></button>)}</div>}

      <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ flex: 1 }}>{busy ? 'A guardar…' : id ? 'Guardar alterações' : 'Publicar post'}</button>
        <Link className="btn btn-ghost" href="/anuncios">Cancelar</Link>
      </div>
      {!id && <button className="btn btn-ghost" type="button" disabled={busy} onClick={rascunho} style={{ width: '100%', marginTop: 8 }}>Guardar rascunho</button>}
      <p className="u-caption" style={{ textAlign: 'center' }}>O seu post será visível para todos os visitantes do Sokofy.</p>
    </form>
  );
}
