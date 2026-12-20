'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { mt } from '@/lib/format';

export default function ConvitesView() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { request('GET', '/revendedor/me/referrals').then((r) => setD(r?.data || {})).catch(() => setD({})); }, []);
  if (d === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const code = d.referralCode || user?.referralCode || '';
  const link = code ? `${typeof window !== 'undefined' ? window.location.origin : ''}/registar?ref=${encodeURIComponent(code)}` : '';
  const st = d.stats || {};
  async function copiar() { try { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch {} }
  return (
    <>
      <div className="cart-summary" style={{ display: 'grid', gap: 6, marginBottom: 14 }}>
        <div className="cart-sum-row"><span>Referidos directos</span><b>{st.directReferrals || 0}</b></div>
        <div className="cart-sum-row"><span>Volume de vendas</span><b>{mt(st.totalSalesVolume || 0)}</b></div>
        <div className="cart-sum-row"><span>Comissões ganhas</span><b>{mt(st.totalCommissions || 0)}</b></div>
      </div>
      {code ? (
        <>
          <p className="u-caption">O seu link de referência</p>
          <p style={{ overflowWrap: 'anywhere', fontSize: 13 }}>{link}</p>
          <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar link'}</button>
            <a className="btn btn-outline" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent('Junta-te à Sokofy: ' + link)}`}>Partilhar no WhatsApp</a>
          </p>
          <p className="u-caption">Código: <b>{code}</b></p>
        </>
      ) : <div className="nx-empty"><p>Ainda não tem código de referência.</p></div>}
    </>
  );
}
