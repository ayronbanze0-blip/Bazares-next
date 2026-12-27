'use client';
import Icone from '@/components/Icone';
import { partilharSelo } from '@/lib/selo-compra';
import { useRef, useState } from 'react';
import { request } from '@/lib/api';

const Estrela = ({ on }) => <svg width="30" height="30" viewBox="0 0 24 24" fill={on ? '#F59E0B' : 'none'} stroke={on ? '#F59E0B' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>;

function Item({ ordemId, produtoId, nome, imagem }) {
  const [r, setR] = useState(0);
  const [com, setCom] = useState('');
  const [rec, setRec] = useState(undefined);
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const unica = useRef(false);
  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return;
    if (!r) return setErro('Seleccione uma classificação.');
    setErro(''); setBusy(true); unica.current = true;
    try { await request('POST', '/reviews', { body: { orderId: ordemId, productId: produtoId, rating: r, comment: com.trim(), recommend: rec } }); setFeito(true); }
    catch (er) { unica.current = false; setErro(er?.status === 409 ? 'Já avaliou este produto.' : er?.message || 'Não foi possível enviar a avaliação.'); }
    setBusy(false);
  }
  if (feito) return (
    <div style={{ marginBottom: 10 }}>
      <p className="alert a-ok" role="status">Avaliação de “{nome}” enviada. Obrigado!</p>
      {r === 5 && <button type="button" className="btn btn-terra btn-sm u-mt-10" onClick={() => partilharSelo({ nome, estrelas: 5, imagem })}><Icone n="share" s={15} w={2} /> Partilhar selo &quot;Compre Feliz&quot;</button>}
    </div>
  );
  return (
    <form onSubmit={enviar} noValidate style={{ border: '1px solid var(--brd)', borderRadius: 12, padding: 12, marginBottom: 10 }}>
      <b style={{ overflowWrap: 'anywhere' }}>{nome}</b>
      <div role="radiogroup" aria-label="Classificação" style={{ display: 'flex', gap: 2, margin: '6px 0' }}>{[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" role="radio" aria-checked={r === k} aria-label={`${k} ${k === 1 ? 'estrela' : 'estrelas'}`} onClick={() => setR(k)} style={{ background: 'none', border: 0, padding: 2, cursor: 'pointer', color: 'inherit' }}><Estrela on={k <= r} /></button>)}</div>
      <textarea className="input" rows={2} maxLength={500} value={com} onChange={(e) => setCom(e.target.value)} placeholder="Comentário (opcional)" aria-label="Comentário" />
      <div style={{ display: 'flex', gap: 8, margin: '8px 0' }}>
        <button type="button" className={rec === true ? 'btn btn-primary' : 'btn btn-outline'} aria-pressed={rec === true} onClick={() => setRec(rec === true ? undefined : true)}>Recomendo</button>
        <button type="button" className={rec === false ? 'btn btn-primary' : 'btn btn-outline'} aria-pressed={rec === false} onClick={() => setRec(rec === false ? undefined : false)}>Não recomendo</button>
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'A enviar…' : 'Enviar avaliação'}</button>
    </form>
  );
}

// Só o comprador, só depois de ENTREGUE. O backend recusa avaliações repetidas.
export default function AvaliarEncomenda({ ordem }) {
  const itens = (ordem.items || []).map((i) => ({ id: i.productId || i.product?.id, nome: i.name || i.product?.name || 'Produto', imagem: i.product?.images?.[0]?.url || i.imageUrl || i.image || null })).filter((i, k, a) => i.id && a.findIndex((x) => x.id === i.id) === k);
  if (!itens.length) return null;
  return <><h2 className="nx-sec">Avaliar a compra</h2>{itens.map((i) => <Item key={i.id} ordemId={ordem.id} produtoId={i.id} nome={i.nome} imagem={i.imagem} />)}</>;
}
