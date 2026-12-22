'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { dataLonga } from '@/lib/dinheiro';
import { perguntar } from '@/lib/camadas';

const ESTADOS = [['', 'Abertas'], ['RESOLVED_REFUND', 'Reembolsadas'], ['RESOLVED_REJECTED', 'Rejeitadas'], ['CANCELLED', 'Canceladas']];

// Disputas: o administrador decide REEMBOLSAR (devolve o dinheiro ao comprador) ou REJEITAR, sempre com justificação.
export default function AdminDisputas() {
  const [st, setSt] = useState(''), [l, setL] = useState(null), [erro, setErro] = useState(''), [aberto, setAberto] = useState(null), [texto, setTexto] = useState(''), [ocupado, setOcupado] = useState(false);
  const ler = useCallback(async () => { try { setL((await request('GET', '/admin/disputes', { params: { status: st || undefined, limit: 30 } }))?.data?.disputes || []); setErro(''); } catch (e) { setL([]); setErro(e?.message || 'Não foi possível carregar.'); } }, [st]);
  useEffect(() => { setL(null); ler(); }, [ler]);
  async function decidir(d, decision) {
    if (ocupado) return;
    if (texto.trim().length < 5) return setErro('Escreva a justificação (mín. 5 letras); o comprador e o vendedor vão vê-la.');
    if (!await perguntar(decision === 'REFUND' ? 'Aprovar o REEMBOLSO ao comprador? Esta ação move dinheiro e não se desfaz.' : 'REJEITAR esta disputa?')) return;
    setOcupado(true); setErro('');
    try { await request('POST', `/admin/disputes/${encodeURIComponent(d.id)}/resolve`, { body: { decision, resolution: texto.trim() } }); setAberto(null); setTexto(''); await ler(); }
    catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setOcupado(false);
  }
  return (
    <>
      <div className="nx-chips">{ESTADOS.map(([k, t]) => <a key={k} href="#" aria-current={st === k} onClick={(e) => { e.preventDefault(); setSt(k); }}>{t}</a>)}</div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !l.length ? <div className="nx-empty"><h3>Sem disputas</h3></div> : l.map((d) => (
        <div key={d.id} className="nx-loja" style={{ display: 'block', marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>Encomenda {String(d.orderId).slice(-8)}</b><span className="u-caption">{d.status}</span></div>
          <div className="u-caption">{d.reason} · {dataLonga(d.createdAt)}{d.order?.total ? ` · ${mt(d.order.total)}` : ''}</div>
          <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', margin: '6px 0' }}>{d.description}</p>
          {d.sellerResponse && <p className="u-caption">Vendedor: {d.sellerResponse}</p>}
          {d.resolution && <p className="u-caption">Decisão: {d.resolution}{d.refundAmount ? ` (reembolso ${mt(d.refundAmount)})` : ''}</p>}
          {['OPEN', 'SELLER_RESPONDED'].includes(d.status) && (aberto === d.id
            ? <div style={{ display: 'grid', gap: 6 }}><textarea rows={3} maxLength={1500} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Justificação da decisão" aria-label="Justificação" />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn btn-primary" disabled={ocupado} onClick={() => decidir(d, 'REFUND')}>Reembolsar comprador</button><button className="btn btn-outline" disabled={ocupado} onClick={() => decidir(d, 'REJECT')}>Rejeitar disputa</button><button className="btn btn-outline" onClick={() => { setAberto(null); setTexto(''); }}>Voltar</button></div></div>
            : <button className="btn btn-primary" onClick={() => { setAberto(d.id); setTexto(''); setErro(''); }}>Decidir</button>)}
        </div>
      ))}
    </>
  );
}
