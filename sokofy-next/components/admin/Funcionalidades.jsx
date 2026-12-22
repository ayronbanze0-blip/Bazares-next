'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
export default function Funcionalidades() {
  const [l, setL] = useState(null);
  const [erro, setErro] = useState('');
  const ler = useCallback(async () => {
    try { const d = (await request('GET', '/admin/feature-flags'))?.data; const f = d?.flags || d?.featureFlags || d || {}; setL(Array.isArray(f) ? f.map((x) => ({ key: x.key, enabled: !!(x.enabled ?? x.value) })) : Object.entries(f).map(([key, v]) => ({ key, enabled: !!(v?.enabled ?? v) }))); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); }
  }, []);
  useEffect(() => { ler(); }, [ler]);
  async function mudar(f) { if (!await perguntar(`${f.enabled ? 'Desligar' : 'Ligar'} "${f.key}" para todos os utilizadores?`)) return; try { await request('PUT', `/admin/feature-flags/${encodeURIComponent(f.key)}`, { body: { enabled: !f.enabled } }); await ler(); } catch (e) { setErro(e?.message || 'Não foi possível guardar.'); } }
  if (!l) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return <>{erro && <p className="alert a-err" role="alert">{erro}</p>}<div style={{ display: 'grid', gap: 8 }}>{l.map((f) => <div key={f.key} className="nx-loja" style={{ justifyContent: 'space-between' }}><b style={{ overflowWrap: 'anywhere' }}>{f.key}</b><button className={f.enabled ? 'btn btn-primary' : 'btn btn-outline'} type="button" onClick={() => mudar(f)} aria-pressed={f.enabled}>{f.enabled ? 'Ligada' : 'Desligada'}</button></div>)}</div></>;
}
