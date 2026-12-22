'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { produtoPublicado } from '@/lib/analytics';
import { CATS } from '@/lib/categorias';
import { comprimir } from '@/lib/imagem';
import Campo, { Erro } from '@/components/auth/Campo';
import ImagensCampo from './ImagensCampo';
import { GerarDescricao, SugerirPreco } from './FerramentasPremium';
import ProgressoForm from './ProgressoForm';
import { guardarRascunho, lerRascunho, eliminarRascunho } from '@/lib/rascunhos';
import { perguntar } from '@/lib/camadas';
import SelectFolha from '@/components/ui/SelectFolha';
import { avisar } from '@/lib/avisos';
const CONDICOES = ['Novo', 'Usado - Bom estado', 'Usado - Estado razoável', 'Para peças'];
const ENTREGAS = ['Entrega ao domicílio', 'Recolha no local', 'Envio por correio', 'Combinado'];
const VAZIO = { name: '', description: '', price: '', stock: '1', category: '', subcategory: '', location: '', condition: CONDICOES[0], color: '', size: '', deliveryMethod: ENTREGAS[0], brand: '', deliveryTime: '', warranty: '', returnPolicy: '' };

// Novo produto (POST /products) e edição (PUT /products/:id), ambos multipart como no vanilla.
export default function ProdutoForm({ id }) {
  const router = useRouter();
  const [f, setF] = useState(VAZIO);
  const [novas, setNovas] = useState([]);
  const [existentes, setExistentes] = useState([]);
  const [carregado, setCarregado] = useState(!id);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const unica = useRef(false);
  const [rid, setRid] = useState(null); // id do rascunho aberto (?draft=)
  const [info, setInfo] = useState('');
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  // Retomar rascunho: /novo-produto?draft=<id> (só no produto novo; as fotos não ficam guardadas no rascunho)
  useEffect(() => {
    if (id) return;
    const d = new URLSearchParams(window.location.search).get('draft'); if (!d) return;
    const r = lerRascunho('produto', d);
    if (r) { setF({ ...VAZIO, ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, r[k] == null ? VAZIO[k] : String(r[k])])) }); setRid(r.id); setInfo('Rascunho retomado. Volte a adicionar as fotos.'); }
    else setInfo('Esse rascunho já não existe neste aparelho.');
  }, [id]);

  function rascunho() {
    if (!f.name.trim() && !f.description.trim()) return setErro('Escreva pelo menos o nome ou a descrição para guardar o rascunho.');
    const novoId = guardarRascunho('produto', f, rid ?? undefined);
    if (novoId == null) return setErro('Não foi possível guardar o rascunho neste aparelho.');
    setRid(novoId); setErro(''); setInfo('Rascunho guardado. As fotos não ficam guardadas: adicione-as quando continuar.');
  }

  useEffect(() => {
    if (!id) return;
    request('GET', `/products/${encodeURIComponent(id)}`).then((r) => {
      const p = r?.data?.product || r?.data || {};
      setF({ ...VAZIO, ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, p[k] == null ? VAZIO[k] : String(p[k])])) });
      setExistentes((p.images || []).map((im) => ({ id: im.id, url: im.url })));
      setCarregado(true);
    }).catch((e) => { setErro(e?.message || 'Não foi possível carregar o produto.'); setCarregado(true); });
  }, [id]);

  async function removerExistente(im) {
    if (!im.id || !await perguntar('Remover esta foto?')) return;
    try { await request('DELETE', `/products/images/${encodeURIComponent(im.id)}`); setExistentes((l) => l.filter((x) => x.id !== im.id)); } catch (e) { setErro(e?.message || 'Não foi possível remover a foto.'); }
  }

  // A primeira foto é a capa. Só se grava a ordem quando não há fotos novas (o servidor anexa as novas no fim).
  const mover = (i, d) => setExistentes((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const [melhorando, setMelhorando] = useState('');
  async function melhorar(im) {
    if (melhorando || !im.id) return;
    setMelhorando(im.id); setErro('');
    try { const u = (await request('POST', '/premium/enhance-photo', { body: { imageUrl: im.url, imageId: im.id } }))?.data?.enhancedUrl; if (u) { setExistentes((l) => l.map((x) => (x.id === im.id ? { ...x, url: u } : x))); setInfo('Fotografia melhorada.'); } }
    catch (er) { setErro(er?.message || 'Não foi possível melhorar a fotografia.'); }
    setMelhorando('');
  }

  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return;
    const preco = Number(f.price), stock = parseInt(f.stock, 10);
    if (f.name.trim().length < 3) return setErro('Escreva o nome do produto (mínimo 3 letras).');
    if (f.description.trim().length < 10) return setErro('Escreva uma descrição com pelo menos 10 caracteres.');
    if (!(preco > 0)) return setErro('Indique um preço válido.');
    if (!Number.isInteger(stock) || stock < 0) return setErro('Indique um stock válido.');
    if (!f.category) return setErro('Escolha a categoria.');
    if (!existentes.length && !novas.length) return setErro('Adicione pelo menos uma foto.');
    if (stock === 0 && !await perguntar('O stock está a 0, por isso o produto aparece como esgotado. Guardar mesmo assim?')) return;
    setErro(''); setBusy(true); unica.current = true;
    try {
      const fd = new FormData();
      Object.entries({ ...f, name: f.name.trim(), description: f.description.trim(), price: preco, stock }).forEach(([k, v]) => { if (v !== '' && v != null) fd.append(k, v); });
      for (const file of novas) fd.append('images', await comprimir(file));
      const r = id ? await request('PUT', `/products/${encodeURIComponent(id)}`, { body: fd }) : await request('POST', '/products', { body: fd });
      const p = r?.data?.product;
      if (id && existentes.length > 1 && !novas.length) await request('PATCH', `/products/${encodeURIComponent(id)}/images/reorder`, { body: { imageIds: existentes.map((x) => x.id) } }).catch(() => {});
      const falhas = r?.data?.imageUploadErrors?.length || 0;
      if (falhas) avisar(r?.message || 'Produto guardado, mas algumas fotos falharam. Adicione-as de novo em Editar.', 'warn');
      if (!id && p) produtoPublicado(p);
      if (rid != null) eliminarRascunho('produto', rid);
      router.replace(p?.slug || p?.id ? `/produto/${p.slug || p.id}` : '/meus-produtos');
    } catch (er) { unica.current = false; setBusy(false); setErro(er?.message || 'Não foi possível guardar o produto.'); }
  }
  if (!carregado) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const sel = (k, l, ops) => <div className="fg"><label htmlFor={k}>{l}</label><SelectFolha titulo={l} id={k} value={f[k]} onChange={(e) => set(k)(e.target.value)}>{ops.map((o) => <option key={o}>{o}</option>)}</SelectFolha></div>;
  const subs = CATS.find((c) => c.l === f.category)?.subs || [];
  return (
    <form onSubmit={enviar} noValidate>
      <Erro msg={erro} />
      {info && <p className="nx-sub" role="status">{info}</p>}
      <ImagensCampo ficheiros={novas} onChange={setNovas} max={20} existentes={existentes} onRemoverExistente={removerExistente} onMover={id ? mover : undefined} onMelhorar={id ? melhorar : undefined} />
      <ProgressoForm passos={[['nome', f.name.trim().length > 0], ['descrição', f.description.trim().length >= 10], ['preço', Number(f.price) > 0], ['categoria', !!f.category], ['foto', existentes.length + novas.length > 0]]} />
      <Campo label="Nome do produto" name="name" value={f.name} onChange={set('name')} maxLength={120} required />
      <div className="fg"><label htmlFor="description">Descrição</label><textarea id="description" className="input" rows={5} maxLength={3000} value={f.description} onChange={(e) => set('description')(e.target.value)} /></div>
      <GerarDescricao f={f} set={set} categoria={(c) => setF((o) => ({ ...o, category: c, subcategory: '' }))} />
      <Campo label="Preço (MT)" name="price" type="number" inputMode="decimal" value={f.price} onChange={set('price')} min="0" required />
      <SugerirPreco f={f} set={set} />
      <Campo label="Stock" name="stock" type="number" inputMode="numeric" value={f.stock} onChange={set('stock')} min="0" required />
      <div className="fg"><label htmlFor="category">Categoria</label><SelectFolha titulo="Categoria" id="category" value={f.category} onChange={(e) => setF((o) => ({ ...o, category: e.target.value, subcategory: '' }))}><option value="">— escolher —</option>{CATS.map((c) => <option key={c.l}>{c.l}</option>)}</SelectFolha></div>
      {subs.length > 0 && <div className="fg"><label htmlFor="subcategory">Subcategoria</label><SelectFolha titulo="Subcategoria" id="subcategory" value={f.subcategory} onChange={(e) => set('subcategory')(e.target.value)}><option value="">—</option>{subs.map((s) => <option key={s}>{typeof s === 'string' ? s : s.l}</option>)}</SelectFolha></div>}
      {sel('condition', 'Estado', CONDICOES)}
      {sel('deliveryMethod', 'Entrega', ENTREGAS)}
      <Campo label="Localização" name="location" value={f.location} onChange={set('location')} autoComplete="address-level2" />
      <Campo label="Cor (opcional)" name="color" value={f.color} onChange={set('color')} />
      <Campo label="Tamanho (opcional)" name="size" value={f.size} onChange={set('size')} />
      <Campo label="Marca (opcional)" name="brand" value={f.brand} onChange={set('brand')} />
      <Campo label="Prazo de entrega (opcional)" name="deliveryTime" value={f.deliveryTime} onChange={set('deliveryTime')} />
      <Campo label="Garantia (opcional)" name="warranty" value={f.warranty} onChange={set('warranty')} />
      <Campo label="Política de devolução (opcional)" name="returnPolicy" value={f.returnPolicy} onChange={set('returnPolicy')} />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A guardar…' : id ? 'Guardar alterações' : 'Publicar produto'}</button>
      {!id && <button className="btn btn-ghost" type="button" disabled={busy} onClick={rascunho} style={{ width: '100%', marginTop: 8 }}>Guardar rascunho</button>}
    </form>
  );
}
