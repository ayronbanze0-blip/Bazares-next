'use client';
import { useMemo, useRef, useState } from 'react';
import TABLE from '@/lib/endpoints.json';
import { descarregar, request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';

// Catálogo dos endpoints do backend para consulta e teste (porta de admin-api.html). Só admin; escritas pedem confirmação (corre em produção).
const COR = { GET: 'b-grn', POST: 'b-blu', PUT: 'b-gld', PATCH: 'b-gld', DELETE: 'b-red' };
const LISTA = TABLE.map(([group, name, method, path, auth, role, dl]) => ({ group, name, method, path, auth, role, download: !!dl, id: `${method} ${path}` }));
const GRUPOS = [...new Set(LISTA.map((m) => m.group))];
const CONTA = LISTA.reduce((c, m) => ((c[m.group] = (c[m.group] || 0) + 1), c), {});

function Executor({ m }) {
  const parametros = (m.path.match(/:([A-Za-z]+)/g) || []).map((p) => p.slice(1));
  const [pv, setPv] = useState({}), [texto, setTexto] = useState(''), [saida, setSaida] = useState(''), [aExecutar, setAExecutar] = useState(false);
  const trava = useRef(false);
  const leitura = m.method === 'GET' || m.method === 'DELETE';
  async function correr() {
    if (trava.current) return;
    let dados;
    try { dados = texto.trim() ? JSON.parse(texto) : undefined; } catch { setSaida('JSON inválido.'); return; }
    const falta = parametros.find((p) => !String(pv[p] || '').trim());
    if (falta) { setSaida(`Falta o parâmetro "${falta}".`); return; }
    if (m.method !== 'GET' && !await perguntar(`Executar ${m.method} ${m.path} em PRODUÇÃO?`)) return;
    const caminho = m.path.replace(/:([A-Za-z]+)/g, (_, k) => encodeURIComponent(String(pv[k]).trim()));
    trava.current = true; setAExecutar(true); setSaida('A executar…');
    try {
      if (m.download) { await descarregar(caminho, dados, 'ficheiro-' + Date.now()); setSaida('Ficheiro descarregado.'); }
      else {
        const r = await request(m.method, caminho, m.method === 'GET' || m.method === 'DELETE' ? { params: dados } : { body: dados });
        setSaida('✓ OK\n' + JSON.stringify(r, null, 2));
      }
    } catch (e) { setSaida(`✗ ${e?.status || ''} ${e?.message || e}\n` + (e?.errors ? JSON.stringify(e.errors, null, 2) : '')); }
    finally { trava.current = false; setAExecutar(false); }
  }
  return (
    <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
      {parametros.map((p) => <input key={p} className="input" aria-label={p} placeholder={`${p} (parâmetro do caminho)`} value={pv[p] || ''} onChange={(e) => setPv({ ...pv, [p]: e.target.value })} />)}
      <textarea className="input" rows={3} aria-label={leitura ? 'Query em JSON' : 'Corpo em JSON'} value={texto} onChange={(e) => setTexto(e.target.value)} style={{ fontFamily: 'monospace', fontSize: 12 }}
        placeholder={leitura ? 'Query em JSON, ex.: {"page":1,"limit":20}' : 'Corpo em JSON, ex.: {"campo":"valor"}'} />
      <button type="button" className="btn btn-primary" disabled={aExecutar} onClick={correr}>Executar {m.download ? '(descarrega ficheiro)' : ''}</button>
      {saida && <pre aria-live="polite" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12, maxHeight: 320, overflow: 'auto', margin: 0 }}>{saida}</pre>}
    </div>
  );
}

export default function AdminApi() {
  const [grupo, setGrupo] = useState(''), [q, setQ] = useState(''), [aberto, setAberto] = useState(null);
  const linhas = useMemo(() => {
    const t = q.trim().toLowerCase();
    return LISTA.filter((m) => (!grupo || m.group === grupo) && (!t || `${m.method} ${m.path} ${m.group}.${m.name}`.toLowerCase().includes(t)));
  }, [grupo, q]);
  return (
    <div>
      <p className="u-caption">Catálogo dos endpoints do backend para consulta e teste ({LISTA.length} endpoints).</p>
      <input className="input" type="search" aria-label="Procurar endpoints" placeholder="Procurar (ex.: coupons, /orders, DELETE)" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setAberto(null); }} style={{ marginBottom: 10 }} />
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6, marginBottom: 10 }}>
        {['', ...GRUPOS].map((k) => <button key={k} type="button" className={`btn btn-sm ${k === grupo ? 'btn-primary' : 'btn-soft'}`} style={{ flex: '0 0 auto' }} onClick={() => { setGrupo(k); setAberto(null); }}>{k ? `${k} ${CONTA[k]}` : 'Todos'}</button>)}
      </div>
      {!linhas.length ? <div className="nx-empty"><p>Nenhum endpoint encontrado.</p></div> : linhas.map((m) => (
        <div key={m.id} className="card" style={{ padding: '10px 12px', marginBottom: 8 }}>
          <div role="button" tabIndex={0} aria-expanded={aberto === m.id} style={{ cursor: 'pointer', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
            onClick={() => setAberto(aberto === m.id ? null : m.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setAberto(aberto === m.id ? null : m.id))}>
            <span className={`badge ${COR[m.method]}`}>{m.method}</span>
            <code style={{ fontSize: 13, wordBreak: 'break-all', flex: 1, minWidth: 0 }}>{m.path}</code>
            {m.auth === 'y' ? <span className="badge b-gray">login</span> : m.auth === 'o' ? <span className="badge b-gray">opc.</span> : null}
            {m.role ? <span className="badge b-gray">{m.role}</span> : null}
          </div>
          <div className="u-caption" style={{ marginTop: 4 }}>{m.group}.{m.name}()</div>
          {aberto === m.id && <Executor m={m} />}
        </div>
      ))}
    </div>
  );
}
