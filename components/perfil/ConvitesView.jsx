'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import { mt } from '@/lib/format';

export default function ConvitesView() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { request('GET', '/revendedor/me/referrals').then((r) => setD(r?.data || {})).catch(() => setD({})); }, []);
  if (d === null) return <div className="empty" aria-busy="true">A carregar…</div>;
  const code = d.referralCode || user?.referralCode || '';
  const link = code ? `${typeof window !== 'undefined' ? window.location.origin : ''}/registar?ref=${encodeURIComponent(code)}` : '';
  const st = d.stats || {};
  async function copiar() { try { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch {} }
  const zap = `https://wa.me/?text=${encodeURIComponent('Registe-se no Sokofy — o marketplace moçambicano: ' + link)}`;
  const passos = [['Partilhe o link', 'Envie o seu link a amigos e conhecidos que queiram vender no Sokofy.'], ['Eles registam-se', 'Quem criar conta pelo seu link fica ligado à sua rede de referidos.'], ['Eles vendem', 'O volume de vendas dos seus referidos é somado na sua conta.'], ['Você ganha', 'Recebe comissão sobre as vendas dos seus referidos diretos.']];
  return (
    <>
      <div className="stats-row">
        {[[st.directReferrals || 0, 'Referidos directos', 'var(--g-green)', ' acc'], [mt(st.totalSalesVolume || 0), 'Volume de vendas', 'var(--g-gold)', ''], [mt(st.totalCommissions || 0), 'Comissões ganha', 'var(--b-500)', '']].map(([v, l, cor, cls]) => (
          <div key={l} className={`stat${cls}`}><div className="stat-accent-bar" style={{ background: cor }} /><div className="val">{v}</div><div className="lbl">{l}</div></div>
        ))}
      </div>
      <div className="widget-grid">
        {code ? (
          <div className="card">
            <h4 className="u-mb-6"><Icone n="link" s={14} /> O seu link de referência</h4>
            <p style={{ fontSize: 13, marginBottom: 16 }}>Partilhe este link. Quando alguém criar conta através dele, será contabilizado como seu referido.</p>
            <div className="link-box u-mb-12"><span style={{ fontSize: 11 }}>{link}</span><button type="button" className="btn btn-xs btn-primary" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button></div>
            <div className="card card-sm" style={{ background: 'var(--b-50)', borderColor: 'var(--b-100)' }}>
              <div style={{ fontSize: 11, color: 'var(--t4)', marginBottom: 4 }}>Código de referência</div>
              <div className="code-box" style={{ fontSize: 22, background: 'var(--b-50)', color: 'var(--b-600)', letterSpacing: 4, border: '1.5px solid var(--b-200)' }}>{code}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href={zap}><Icone n="chat" s={14} /> Partilhar WhatsApp</a>
              <button type="button" className="btn btn-soft btn-sm" onClick={copiar}><Icone n="clipboard" s={14} /> Copiar link</button>
            </div>
          </div>
        ) : <div className="empty"><p>Ainda não tem código de referência.</p></div>}
        <section className="hm-card" style={{ marginTop: 14 }}>
          <div className="hm-card-hd"><h2>Como funciona</h2></div>
          <div className="hm-card-bd"><ol className="hm-steps" style={{ marginBottom: -14 }}>{passos.map(([t, x]) => <li key={t}><b>{t}</b><span>{x}</span></li>)}</ol></div>
        </section>
      </div>
      {d.referrals?.length ? (
        <>
          <div className="sh u-mt-8"><h2>Os meus referidos <span style={{ color: 'var(--t4)', fontWeight: 400 }}>({d.referrals.length})</span></h2></div>
          <div className="tbl-wrap"><table><thead><tr><th>Nome</th><th>Email</th><th>Conta</th><th>Data</th><th>Volume</th></tr></thead>
            <tbody>{d.referrals.map((r, i) => (
              <tr key={r.id || i}><td className="u-fw-600">{r.name || 'N/D'}</td><td style={{ color: 'var(--t3)' }}>{r.email || 'N/D'}</td><td><span className={`badge ${r.bazar ? 'b-grn' : 'b-gray'}`}>{r.bazar ? 'Com loja' : 'Sem loja'}</span></td><td style={{ color: 'var(--t3)' }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('pt-MZ') : ''}</td><td style={{ fontWeight: 700, color: 'var(--b-600)' }}>{mt(r.salesVolume || 0)}</td></tr>
            ))}</tbody></table></div>
        </>
      ) : null}
    </>
  );
}
