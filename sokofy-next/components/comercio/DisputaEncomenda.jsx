'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { dataLonga } from '@/lib/dinheiro';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import SelectFolha from '@/components/ui/SelectFolha';

const MOTIVOS = { NOT_RECEIVED: 'Não recebi a encomenda', NOT_AS_DESCRIBED: 'Diferente do anunciado', DAMAGED: 'Chegou danificado', WRONG_ITEM: 'Recebi o artigo errado', OTHER: 'Outro motivo' };
const ESTADOS = { OPEN: 'Aberta', SELLER_RESPONDED: 'Vendedor respondeu', RESOLVED_REFUND: 'Resolvida: reembolso', RESOLVED_REJECTED: 'Resolvida: rejeitada', CANCELLED: 'Cancelada' };
const ABERTA = ['OPEN', 'SELLER_RESPONDED'];

// Disputa e recibo de uma encomenda. Comprador: abre/cancela. Vendedor: responde. A decisão e o reembolso são sempre do administrador.
export default function DisputaEncomenda({ ordem, papel, semAbrir = false }) {
  const [d, setD] = useState(undefined), [aberto, setAberto] = useState(false), [motivo, setMotivo] = useState('NOT_RECEIVED'), [desc, setDesc] = useState(''), [resp, setResp] = useState(''), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(''), [rec, setRec] = useState(null);
  const lerDisputa = () => request('GET', papel === 'comprador' ? '/disputes/mine' : '/disputes/received', { params: { limit: 50 } }).then((r) => { const l = r?.data?.items || r?.data?.disputes || []; setD(l.find((x) => x.orderId === ordem.id) || null); }).catch(() => setD(null));
  useEffect(() => { lerDisputa(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [ordem.id]);
  async function correr(fn) { if (ocupado) return; setOcupado(true); setErro(''); try { await fn(); await lerDisputa(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setOcupado(false); }
  const abrir = (ev) => { ev.preventDefault(); if (desc.trim().length < 10) return setErro('Descreva o problema (mín. 10 letras).'); correr(async () => { await request('POST', `/orders/${encodeURIComponent(ordem.id)}/dispute`, { body: { reason: motivo, description: desc.trim() } }); setAberto(false); setDesc(''); }); };
  const responder = (ev) => { ev.preventDefault(); if (resp.trim().length < 5) return setErro('Escreva a sua resposta (mín. 5 letras).'); correr(async () => { await request('POST', `/disputes/${encodeURIComponent(d.id)}/respond`, { body: { response: resp.trim() } }); setResp(''); }); };
  const cancelar = async () => { if (await perguntar('Cancelar esta disputa?')) correr(() => request('POST', `/disputes/${encodeURIComponent(d.id)}/cancel`)); };
  async function recibo() { setErro(''); try { setRec((await request('GET', `/orders/${encodeURIComponent(ordem.id)}/receipt`))?.data || {}); } catch (e) { setErro(e?.message || 'Recibo indisponível.'); } }
  const podeAbrir = papel === 'comprador' && !semAbrir && !['PENDENTE', 'CANCELADA'].includes(ordem.status); // o servidor decide se o motivo é válido (prazo, estado, compra segura)
  return (
    <section style={{ marginTop: 16 }}>
      <h2 className="nx-sec">Recibo e ajuda</h2>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" onClick={recibo}>Ver recibo</button>
        {papel === 'comprador' && d === null && podeAbrir && !aberto && <button type="button" className="btn btn-outline" onClick={() => setAberto(true)}>Abrir disputa</button>}
      </p>
      {rec && <div className="nx-fee" role="region" aria-label="Recibo"><pre style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12, fontFamily: 'inherit' }}>{Object.entries(rec.receipt || rec).filter(([, v]) => v != null && typeof v !== 'object').map(([k, v]) => `${k}: ${/amount|total|price|fee/i.test(k) && Number(v) ? mt(v) : /At$|date/i.test(k) ? dataLonga(v) : v}`).join('\n')}</pre><button type="button" className="btn btn-outline" onClick={() => window.print()} style={{ marginTop: 8 }}>Imprimir</button></div>}
      {aberto && (
        <form onSubmit={abrir} className="nx-fee">
          <div className="fg"><label htmlFor="dm">Motivo</label><SelectFolha titulo="Motivo" id="dm" value={motivo} onChange={(e) => setMotivo(e.target.value)}>{Object.entries(MOTIVOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</SelectFolha></div>
          <div className="fg"><label htmlFor="dd">O que aconteceu?</label><textarea id="dd" rows={4} maxLength={1500} value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          <p className="u-caption">Se a compra foi segura, o dinheiro fica retido até um administrador decidir.</p>
          <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary" type="submit" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Abrir disputa'}</button><button type="button" className="btn btn-outline" onClick={() => setAberto(false)}>Voltar</button></div>
        </form>
      )}
      {d && (
        <div className="nx-loja" style={{ display: 'block' }}>
          <b>Disputa: {ESTADOS[d.status] || d.status}</b><div className="u-caption">{MOTIVOS[d.reason] || d.reason} · {dataLonga(d.createdAt)}</div>
          {d.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{d.description}</p>}
          {d.sellerResponse && <p className="u-caption">Resposta do vendedor: {d.sellerResponse}</p>}
          {d.resolution && <p className="u-caption">Decisão: {d.resolution}{d.refundAmount ? ` (reembolso ${mt(d.refundAmount)})` : ''}</p>}
          {papel === 'comprador' && ABERTA.includes(d.status) && <button type="button" className="btn btn-outline" disabled={ocupado} onClick={cancelar}>Cancelar disputa</button>}
          {papel === 'vendedor' && ABERTA.includes(d.status) && !d.sellerResponse && (
            <form onSubmit={responder}><div className="fg"><label htmlFor="dr">A sua resposta</label><textarea id="dr" rows={3} maxLength={1500} value={resp} onChange={(e) => setResp(e.target.value)} /></div><button className="btn btn-primary" type="submit" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Responder'}</button></form>
          )}
        </div>
      )}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
    </section>
  );
}
