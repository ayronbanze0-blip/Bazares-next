'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import CarteiraAcoes from '@/components/financeiro/CarteiraAcoes';
import { LinhaMovimento } from './CarteiraView';

// Histórico com "carregar mais"; cada linha abre o recibo.
export default function HistoricoCarteira() {
  const [dir, setDir] = useState('');
  const [lista, setLista] = useState(null);
  const [pag, setPag] = useState(1);
  const [pags, setPags] = useState(1);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const carregar = useCallback(async (page, reset) => {
    setBusy(true); setErro('');
    try {
      const r = await request('GET', '/wallet/me', { params: { page, limit: 30, direction: dir || undefined } });
      const t = r?.data?.transactions || [];
      setLista((o) => (reset || !o ? t : [...o, ...t]));
      setPag(page); setPags(r?.data?.meta?.pages || 1);
    } catch (e) { setErro(e?.message || 'Não foi possível carregar os movimentos.'); setLista((o) => o || []); }
    setBusy(false);
  }, [dir]);
  useEffect(() => { setLista(null); carregar(1, true); }, [carregar]);

  return (
    <>
      <p><Link href="/carteira">‹ Carteira</Link></p>
      <CarteiraAcoes soRecibo />
      <div className="nx-chips">{[['', 'Tudo'], ['IN', 'Entradas'], ['OUT', 'Saídas']].map(([k, l]) => <a key={k} href="#" aria-current={dir === k} onClick={(e) => { e.preventDefault(); setDir(k); }}>{l}</a>)}</div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {lista === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !lista.length ? <div className="nx-empty"><h3>Sem movimentos</h3></div> : (
        <div style={{ display: 'grid', gap: 6 }}>
          {lista.map((t) => <LinhaMovimento key={t.id} t={t} />)}
        </div>
      )}
      {lista?.length > 0 && pag < pags && <p style={{ textAlign: 'center', marginTop: 14 }}><button className="btn btn-outline" disabled={busy} onClick={() => carregar(pag + 1, false)}>{busy ? 'A carregar…' : 'Carregar mais'}</button></p>}
    </>
  );
}
