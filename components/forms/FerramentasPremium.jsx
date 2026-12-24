'use client';
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { CATS } from '@/lib/categorias';
import Folha from '@/components/financeiro/Folha';

// O servidor responde com uma mensagem "… exclusivo/exclusiva … Premium" quando a conta não é Premium.
export const pedePremium = (e) => { const m = e?.message || ''; return m.includes('Premium') && (m.includes('exclusiv') || m.includes('exclusiva')); };

function Aviso({ erro }) {
  if (!erro) return null;
  return <p className="alert a-err" role="alert">{erro.premium ? <>{erro.msg} <Link href="/premium">Ver o Premium</Link></> : erro.msg}</p>;
}
const falha = (e, base) => ({ msg: e?.message || base, premium: pedePremium(e) });

// Descrição com IA (POST /products/generate-description). Preenche a descrição e, se existir, a categoria sugerida.
export function GerarDescricao({ f, set, categoria }) {
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(null), [ok, setOk] = useState(''), [pal, setPal] = useState('');
  async function gerar() {
    if (ocupado) return;
    if (!f.name.trim()) return setErro({ msg: 'Escreva o nome do produto primeiro.' });
    setOcupado(true); setErro(null); setOk('');
    try {
      const d = (await request('POST', '/products/generate-description', { body: { name: f.name.trim(), category: f.category || '', condition: f.condition || '', keywords: pal.trim() } }))?.data || {};
      if (d.description) set('description')(String(d.description));
      if (d.suggestedCategory) { const c = CATS.find((x) => x.l.toLowerCase() === String(d.suggestedCategory).toLowerCase()); if (c && !f.category) categoria(c.l); }
      setOk('Descrição gerada. Reveja antes de publicar.');
    } catch (e) { setErro(falha(e, 'Não foi possível gerar a descrição.')); }
    setOcupado(false);
  }
  return (
    <div style={{ margin: '-4px 0 12px' }}>
      <div className="fg"><label htmlFor="ai-pal" className="u-caption">Palavras-chave para a IA (opcional)</label><input id="ai-pal" value={pal} maxLength={200} onChange={(e) => setPal(e.target.value)} placeholder="ex.: 128 GB, com caixa, pouco uso" /></div>
      <button type="button" className="btn btn-ai btn-sm" onClick={gerar} disabled={ocupado} style={{ width: '100%', justifyContent: 'center' }}>{ocupado ? 'A gerar…' : 'Gerar descrição com IA'}</button>
      {ok && <p className="u-caption" role="status">{ok}</p>}
      <Aviso erro={erro} />
    </div>
  );
}

// Preço sugerido (GET /premium/price-suggestion): precisa de pelo menos 3 produtos semelhantes.
export function SugerirPreco({ f, set }) {
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(null), [d, setD] = useState(null);
  async function sugerir() {
    if (ocupado) return;
    if (!f.category) return setErro({ msg: 'Escolha a categoria primeiro.' });
    setOcupado(true); setErro(null);
    try {
      const r = (await request('GET', '/premium/price-suggestion', { params: { category: f.category, name: f.name.trim() } }))?.data;
      if (!r || Number(r.sampleSize) < 3) setErro({ msg: r?.message || 'Sem dados suficientes para sugerir um preço.' });
      else setD(r);
    } catch (e) { setErro(falha(e, 'Não foi possível sugerir o preço.')); }
    setOcupado(false);
  }
  return (
    <div style={{ margin: '-4px 0 12px' }}>
      <button type="button" className="btn btn-outline" onClick={sugerir} disabled={ocupado}>{ocupado ? 'A analisar preços…' : 'Sugerir preço'}</button>
      <Aviso erro={erro} />
      {d && (
        <Folha titulo="Preço sugerido" sub={`Baseado em ${d.sampleSize} produtos semelhantes já publicados.`} fechar={() => setD(null)}>
          <div className="nx-fee" style={{ textAlign: 'center' }}><div className="u-caption">Preço sugerido</div><div style={{ fontWeight: 800, fontSize: 22 }}>{mt(d.suggested)}</div></div>
          <div className="cart-sum-row"><span>Mín {mt(d.min)}</span><span>Média {mt(d.average)}</span><span>Máx {mt(d.max)}</span></div>
          <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => { set('price')(String(d.suggested)); setD(null); }}>Usar este preço</button>
        </Folha>
      )}
    </div>
  );
}
