'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
const nome = (k) => k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
function planos(o, pre = '', out = []) { Object.entries(o || {}).forEach(([k, v]) => { if (typeof v === 'number') out.push([pre + nome(k), v]); else if (v && typeof v === 'object' && !Array.isArray(v) && !pre) planos(v, nome(k) + ' · ', out); }); return out; }
export default function Resumo() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { request('GET', '/admin/overview').then((r) => setD(r?.data || {})).catch((e) => { setErro(e?.message || 'Não foi possível carregar.'); setD({}); }); }, []);
  if (!d) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const l = planos(d.overview || d);
  return <>{erro && <p className="alert a-err" role="alert">{erro}</p>}<div className="nx-lojas">{l.map(([k, v]) => <div key={k} className="nx-loja" style={{ display: 'block' }}><div className="u-caption">{k}</div><div style={{ fontSize: 22, fontWeight: 800 }}>{v.toLocaleString('pt-MZ')}</div></div>)}</div>{!l.length && !erro && <div className="nx-empty"><h3>Sem dados</h3></div>}</>;
}
