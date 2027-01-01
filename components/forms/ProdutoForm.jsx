'use client';
import { useHistorico } from '@/lib/historico';
import PublicarComo from '@/components/business/PublicarComo';
import SeletorCategoria from './SeletorCategoria';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { produtoPublicado } from '@/lib/analytics';
import { eServico } from '@/lib/categorias';
import { comprimir } from '@/lib/imagem';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { Erro } from '@/components/auth/Campo';
import { mt } from '@/lib/format';
import ImagensCampo from './ImagensCampo';
import { GerarDescricao, SugerirPreco } from './FerramentasPremium';
import { guardarRascunho, lerRascunho, eliminarRascunho } from '@/lib/rascunhos';
import { perguntar } from '@/lib/camadas';
import SelectFolha from '@/components/ui/SelectFolha';

const CONDICOES = ['Novo', 'Usado - Bom estado', 'Usado - Estado razoável', 'Para peças'];
const ENTREGAS = ['Entrega ao domicílio', 'Recolha no local', 'Envio por correio', 'Combinado'];
const PRAZOS = ['', 'No mesmo dia', '1 a 2 dias', '3 a 5 dias', 'Mais de 5 dias'];
const GARANTIAS = ['', '7 dias', '30 dias', '3 meses', '6 meses', '1 ano'];
const DEVOLUCOES = ['', 'Aceita em 7 dias', 'Aceita em 15 dias', 'Aceita em 30 dias'];
export const VAZIO = { name: '', description: '', price: '', stock: '1', category: '', subcategory: '', location: '', condition: CONDICOES[0], color: '', size: '', deliveryMethod: ENTREGAS[0], brand: '', deliveryTime: '', warranty: '', returnPolicy: '', model: '', sku: '', weightGrams: '', dimensions: '', wholesalePrice: '', wholesaleMinQty: '', minOrderQty: '' };

// Novo produto (POST /products) e edição (PUT /products/:id), ambos multipart como no vanilla.
export default function ProdutoForm({ id, servico }) {
  const router = useRouter();
  const [f, setF, barraF, baseF] = useHistorico(VAZIO);
  useEffect(() => { const c = servico ? 'Serviços' : new URLSearchParams(location.search).get('categoria'); if (c) baseF((o) => ({ ...o, category: c })); }, []);
  const [novas, setNovas] = useState([]);
  const [existentes, setExistentes] = useState([]);
  const [carregado, setCarregado] = useState(!id);
  const [erro, setErro] = useState('');
  const [errs, setErrs] = useState({}); // erros por campo (.fg--err + .field-err-msg), como o vanilla
  const [taxa, setTaxa] = useState(null); // comissão (%) de GET /premium/me, para o cartão «Quanto vou receber?»
  const [custo, setCusto] = useState('');
  const [como, setComo] = useState(id ? '' : 'bazar'); // ao editar, vazio = manter o que estava
  const [calcAberto, setCalcAberto] = useState(false);
  const [busy, setBusy] = useState(false);
  const unica = useRef(false);
  const [rid, setRid] = useState(null); // id do rascunho aberto (?draft=)
  const [info, setInfo] = useState('');
  const set = (k) => (v) => { setF((o) => ({ ...o, [k]: v })); setErrs((o) => (o[k] ? { ...o, [k]: '' } : o)); };
  useEffect(() => { request('GET', '/premium/me').then((r) => { const t = r?.data?.feeRate; setTaxa(typeof t === 'number' ? t : null); }).catch(() => {}); }, []);

  // Retomar rascunho: /novo-produto?draft=<id> (só no produto novo; as fotos não ficam guardadas no rascunho)
  useEffect(() => {
    if (id) return;
    const d = new URLSearchParams(window.location.search).get('draft'); if (!d) return;
    const r = lerRascunho('produto', d);
    if (r) { baseF({ ...VAZIO, ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, r[k] == null ? VAZIO[k] : String(r[k])])) }); setRid(r.id); setInfo('Rascunho retomado. Volte a adicionar as fotos.'); }
    else setInfo('Esse rascunho já não existe neste aparelho.');
  }, [id]);

  // Dados vindos de «Vender um artigo»: usados uma vez, só num produto novo e vazio.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (id || q.get('draft') || q.get('copiar')) return;
    try {
      const v = JSON.parse(sessionStorage.getItem('sk_pre_produto') || 'null'); if (!v) return;
      sessionStorage.removeItem('sk_pre_produto');
      baseF((o) => ({ ...o, name: v.name || o.name, price: v.price || o.price, description: v.description || o.description, condition: v.condition || o.condition }));
      setInfo('Preenchemos o formulário. Confirme os dados e junte as fotos.');
    } catch {}
  }, [id]);

  function rascunho() {
    if (!f.name.trim() && !f.description.trim()) return setErro('Escreva pelo menos o nome ou a descrição para guardar o rascunho.');
    const novoId = guardarRascunho('produto', f, rid ?? undefined);
    if (novoId == null) return setErro('Não foi possível guardar o rascunho neste aparelho.');
    setRid(novoId); setErro(''); setInfo('Rascunho guardado. As fotos não ficam guardadas: adicione-as quando continuar.');
  }

  useEffect(() => {
    const copiar = !id && new URLSearchParams(location.search).get('copiar'); // duplicar: copia os dados, não as fotos
    if (!id && !copiar) return;
    request('GET', `/products/${encodeURIComponent(id || copiar)}`).then((r) => {
      const p = r?.data?.product || r?.data || {};
      baseF({ ...VAZIO, ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, p[k] == null ? VAZIO[k] : String(p[k])])) });
      if (id) setExistentes((p.images || []).map((im) => ({ id: im.id, url: im.url })));
      setCarregado(true);
    }).catch((e) => { setErro(e?.message || 'Não foi possível carregar o produto.'); setCarregado(true); });
  }, [id]);

  async function removerExistente(im) {
    if (!im.id || !await perguntar('Remover esta foto?')) return;
    try { await request('DELETE', `/products/images/${encodeURIComponent(im.id)}`); setExistentes((l) => l.filter((x) => x.id !== im.id)); } catch (e) { setErro(e?.message || 'Não foi possível remover a foto.'); }
  }

  // A primeira foto é a capa. Só se grava a ordem quando não há fotos novas (o servidor anexa as novas no fim).
  const mover = (i, d) => setExistentes((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const [lendo, setLendo] = useState(false);
  async function sugerirPelaFoto() {
    setLendo(true); setErro('');
    try {
      const corpo = new FormData(); corpo.append('foto', await comprimir(novas[0]));
      const r = await request('POST', '/extras/texto-da-foto', { body: corpo });
      // Nunca substitui o que a pessoa já escreveu.
      setF((o) => ({ ...o, name: o.name.trim() ? o.name : r.data.nome, description: o.description.trim() ? o.description : r.data.descricao }));
      setInfo('Texto sugerido pela foto. Confirme antes de publicar.');
    } catch (e) { setErro(e?.message || 'Não foi possível ler a foto.'); }
    setLendo(false);
  }
  const [melhorando, setMelhorando] = useState('');
  async function melhorar(im) {
    if (melhorando || !im.id) return;
    setMelhorando(im.id); setErro('');
    try { const u = (await request('POST', '/premium/enhance-photo', { body: { imageUrl: im.url, imageId: im.id } }))?.data?.enhancedUrl; if (u) { setExistentes((l) => l.map((x) => (x.id === im.id ? { ...x, url: u } : x))); setInfo('Fotografia melhorada.'); } }
    catch (er) { setErro(er?.message || 'Não foi possível melhorar a fotografia.'); }
    setMelhorando('');
  }

  async function enviar(ev) {
    ev.preventDefault();
    if (busy || unica.current) return;
    const preco = Number(f.price), stock = eServico(f.category) ? 1 : parseInt(f.stock, 10);
    const e = {};
    if (f.name.trim().length < 3) e.name = 'Escreva o nome do produto (mínimo 3 letras).';
    if (f.description.trim().length < 10) e.description = 'Escreva uma descrição com pelo menos 10 caracteres.';
    if (!(preco > 0)) e.price = 'Indique um preço válido, maior que 0.';
    if (!Number.isInteger(stock) || stock < 0) e.stock = 'Indique um stock válido.';
    if (!f.category) e.category = 'Escolha uma categoria.';
    if (!existentes.length && !novas.length) e.fotos = 'Adicione pelo menos uma foto.';
    setErrs(e);
    if (Object.keys(e).length) { setErro(Object.values(e)[0]); return document.querySelector('.pg-np .fg--err')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    if (stock === 0 && !await perguntar('O stock está a 0, por isso o produto aparece como esgotado. Guardar mesmo assim?')) return;
    setErro(''); setBusy(true); unica.current = true;
    try {
      const fd = new FormData();
      Object.entries({ ...f, name: f.name.trim(), description: f.description.trim(), price: preco, stock }).forEach(([k, v]) => { if ((v !== '' && v != null) || (id && ['subcategory', 'brand', 'model', 'sku', 'weightGrams', 'dimensions', 'deliveryTime', 'warranty', 'returnPolicy', 'wholesalePrice', 'wholesaleMinQty', 'minOrderQty'].includes(k))) fd.append(k, v ?? ''); });
      if (como) fd.append('publishAs', como);
      for (const file of novas) fd.append('images', await comprimir(file));
      const r = id ? await request('PUT', `/products/${encodeURIComponent(id)}`, { body: fd }) : await request('POST', '/products', { body: fd });
      const p = r?.data?.product;
      if (id && existentes.length > 1 && !novas.length) await request('PATCH', `/products/${encodeURIComponent(id)}/images/reorder`, { body: { imageIds: existentes.map((x) => x.id) } }).catch(() => {});
      const falhas = r?.data?.imageUploadErrors?.length || 0;
      if (falhas) window.alert(r?.message || 'Produto guardado, mas algumas fotos falharam. Adicione-as de novo em Editar.');
      if (r?.data?.detalhesGuardados === false) window.alert('O produto foi guardado, mas os detalhes (marca, modelo, garantia…) não. Tente de novo em Editar.');
      if (!id && p) produtoPublicado(p);
      if (rid != null) eliminarRascunho('produto', rid);
      router.replace(servico ? '/meus-produtos?promover=1' : p?.slug || p?.id ? `/produto/${p.slug || p.id}` : '/meus-produtos');
    } catch (er) { unica.current = false; setBusy(false); setErro(er?.message || 'Não foi possível guardar o produto.'); }
  }
  if (!carregado) return <div className="empty" aria-busy="true">A carregar…</div>;
  const sel = (k, l, ops, vazio) => <div className="fg"><label htmlFor={k}>{l}</label><SelectFolha titulo={l} id={k} value={f[k]} onChange={(e) => set(k)(e.target.value)}>{ops.map((o) => <option key={o} value={o}>{o || vazio}</option>)}</SelectFolha></div>;
  const grp = (k, extra = '') => `fg${errs[k] ? ' fg--err' : ''}${extra}`;
  const preco = Number(f.price) || 0, taxaV = taxa == null ? null : (preco * taxa) / 100, liquido = taxaV == null ? preco : preco - taxaV;
  const custoN = parseFloat(String(custo || '').replace(/\s/g, '').replace(',', '.')) || 0, lucro = liquido - custoN;
  // Um serviço não é um produto: segue para o fluxo próprio.
  if (eServico(f.category)) return (<div className="empty"><p>Um serviço não é um produto.</p><Link className="btn btn-primary" href={id ? `/servicos/${id}/editar` : '/servicos/novo'}>Abrir Soko Services</Link>{!id && <button type="button" className="btn btn-ghost" onClick={() => set('category')('')}>Voltar ao produto</button>}</div>);
  return (
    <>
      <header className="hm-head hm-head--row">
        <div className="hm-head-main">{!servico && <><h1>{id ? 'Editar produto' : 'Adicionar Produto'}</h1><p>{id ? 'Altere os detalhes do artigo' : 'Preencha os detalhes do artigo à venda na sua loja'}</p></>}</div>
        {!id && <Link href="/rascunhos" className="btn btn-ghost btn-sm hm-head-act"><Icone n="folder" s={14} w={2} /> Rascunhos</Link>}
      </header>
      <form className="card np-form-card" onSubmit={enviar} noValidate style={{ maxWidth: 640, margin: '0 auto' }}>{barraF}
        <Erro msg={erro} />
        {info && <p className="form-sec-hint" role="status">{info}</p>}

        <div className="form-sec-label"><b>1</b> Fotos do produto</div>
        <p className="form-sec-hint">A primeira foto é a capa — aparece na loja e nos resultados de pesquisa</p>
        <div className={errs.fotos ? 'fg--err' : undefined}>
          <ImagensCampo vanilla ficheiros={novas} onChange={(l) => { setNovas(l); setErrs((o) => ({ ...o, fotos: '' })); }} max={20} existentes={existentes} onRemoverExistente={removerExistente} onMover={id ? mover : undefined} onMelhorar={id ? melhorar : undefined} />
          {!id && novas.length > 0 && <button type="button" className="btn btn-ghost btn-block u-mt-8" disabled={lendo} onClick={sugerirPelaFoto}>{lendo ? 'A ler a foto…' : 'Sugerir texto pela foto'}</button>}
          <div className="field-err-msg">{errs.fotos}</div>
        </div>

        <div className="form-sec-label"><b>2</b> Informações do produto</div>
        <p className="form-sec-hint">Nome, categoria e descrição — o que o comprador lê primeiro</p>
        <PublicarComo valor={como} mudar={setComo} vazio={id ? 'Manter como está' : undefined} />
        <div className={grp('name')}><label htmlFor="name">Nome do produto *</label><input id="name" name="name" value={f.name} maxLength={120} placeholder="Nome do produto" onChange={(e) => set('name')(e.target.value)} /><div className="field-err-msg">{errs.name}</div></div>
        <div className={grp('category')}><label htmlFor="category">Categoria *</label>
          <SeletorCategoria id="category" categoria={f.category} subcategoria={f.subcategory} aoEscolher={(c, sc) => { setF((o) => ({ ...o, category: c, subcategory: sc })); setErrs((o) => ({ ...o, category: '' })); }} />
          <div className="field-err-msg">{errs.category}</div>
        </div>
        <div className={grp('description')}><label htmlFor="description">Descrição *</label><textarea id="description" rows={3} maxLength={3000} placeholder="Descreva o produto..." value={f.description} onChange={(e) => set('description')(e.target.value)} /><div className="field-counter">{f.description.length}/3000</div><div className="field-err-msg">{errs.description}</div></div>
        <GerarDescricao f={f} set={set} categoria={(c) => setF((o) => ({ ...o, category: c, subcategory: '' }))} />

        <div className="form-sec-label"><b>3</b> Preço e stock</div>
        <p className="form-sec-hint">Quanto custa e quantas unidades tem disponíveis</p>
        <div className="row2">
          <div className={grp('price')}><label htmlFor="price">Preço (MT) *</label><input id="price" name="price" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={f.price} onChange={(e) => set('price')(e.target.value)} /><div className="field-err-msg">{errs.price}</div></div>
          {!eServico(f.category) && <div className={grp('stock')}><label htmlFor="stock">Stock (unidades) *</label><input id="stock" name="stock" type="number" inputMode="numeric" min="0" placeholder="0" value={f.stock} onChange={(e) => set('stock')(e.target.value)} /><div className="field-err-msg">{errs.stock}</div></div>}
        </div>
        <SugerirPreco f={f} set={set} />
        <div className={`pmc${calcAberto ? ' open' : ''}`}>
          <button type="button" className="pmc-hd" aria-expanded={calcAberto} onClick={() => setCalcAberto(!calcAberto)}>
            <span className="pmc-ico"><Icone n="wallet" s={17} w={2.2} /></span>
            <span><b>Quanto vou receber?</b><small>{preco > 0 ? `Recebe cerca de ${mt(liquido)}` : 'Veja a comissão e o seu lucro'}</small></span>
            <span className="pmc-chev"><Icone n="chevronDown" s={18} w={2.4} /></span>
          </button>
          <div className="pmc-body">
            <div className="pmc-row"><span>Preço de venda</span><b>{mt(preco)}</b></div>
            <div className="pmc-row"><span>Comissão do Sokofy {taxa != null && <span>({taxa}%)</span>}</span><b>{taxaV == null ? 'Indisponível' : `- ${mt(taxaV)}`}</b></div>
            <div className="pmc-row pmc-row--net"><span>Recebe</span><b>{mt(liquido)}</b></div>
            <div className="pmc-cost"><label htmlFor="pmc-cost">Quanto lhe custou? (opcional)</label><input id="pmc-cost" className="input" inputMode="decimal" autoComplete="off" placeholder="0" value={custo} onChange={(e) => setCusto(e.target.value)} /></div>
            {custoN > 0 && preco > 0 && <div className={`pmc-prof${lucro < 0 ? ' neg' : ''}`}>{lucro < 0 ? `Prejuízo de ${mt(-lucro)}` : `Lucro de ${mt(lucro)}`}</div>}
            <div className="pmc-note">Cálculo estimado. A entrega e outros custos não estão incluídos.</div>
          </div>
        </div>

        <div className="form-sec-label"><b>4</b> Características</div>
        <p className="form-sec-hint">Estado, marca, cor e tamanho — detalhes que ajudam o comprador a decidir</p>
        <div className="row2">
          {sel('condition', 'Condição *', CONDICOES)}
          <div className="fg"><label htmlFor="brand">Marca</label><input id="brand" name="brand" maxLength={60} placeholder="Ex: Samsung" value={f.brand} onChange={(e) => set('brand')(e.target.value)} /></div>
        </div>
        <div className="row2">
          <div className="fg"><label htmlFor="color">Cor</label><input id="color" name="color" placeholder="Ex: Preto" value={f.color} onChange={(e) => set('color')(e.target.value)} /></div>
          <div className="fg"><label htmlFor="size">Tamanho</label><input id="size" name="size" placeholder="Ex: M / 42" value={f.size} onChange={(e) => set('size')(e.target.value)} /></div>
        </div>

        <div className="form-sec-label"><b>5</b> Localização e entrega</div>
        <p className="form-sec-hint">Onde está o produto e como chega ao comprador</p>
        <div className="fg"><label htmlFor="location">Localização</label><input id="location" name="location" autoComplete="address-level2" placeholder="Ex: Maputo" value={f.location} onChange={(e) => set('location')(e.target.value)} /></div>
        <div className="row2">
          {sel('deliveryMethod', 'Método de entrega *', ENTREGAS)}
          {sel('deliveryTime', 'Prazo de entrega', PRAZOS, 'Não indicar')}
        </div>
        <div className="row2">
          {[['model', 'Modelo'], ['sku', 'Código (SKU)'], ['weightGrams', 'Peso (gramas)'], ['dimensions', 'Dimensões (cm)'], ['minOrderQty', 'Quantidade mínima'], ['wholesalePrice', 'Preço por grosso (MT)'], ['wholesaleMinQty', 'Grosso a partir de (un.)']].map(([k, l]) => <div key={k} className="fg"><label htmlFor={k}>{l}</label><input id={k} value={f[k]} inputMode={k === 'model' || k === 'sku' || k === 'dimensions' ? undefined : 'numeric'} maxLength={80} placeholder="Opcional" onChange={(e) => set(k)(e.target.value)} /></div>)}
        </div>
        <div className="row2">
          {sel('warranty', 'Garantia', GARANTIAS, 'Sem garantia')}
          {sel('returnPolicy', 'Devoluções', DEVOLUCOES, 'Não aceita')}
        </div>

        <div className="np-cta">
          <button className="btn btn-primary u-flex1" type="submit" disabled={busy}><Icone n="check" s={15} w={2.4} /> {busy ? 'A guardar…' : id ? 'Guardar alterações' : 'Publicar produto'}</button>
          <Link className="btn btn-ghost" href="/meus-produtos">Cancelar</Link>
        </div>
        {!id && <button className="btn btn-ghost btn-block u-mt-8" type="button" disabled={busy} onClick={rascunho}><Icone n="folder" s={15} w={2} /> Guardar rascunho</button>}
      </form>
    </>
  );
}
