'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { fotoDoUtilizador } from '@/lib/foto-utilizador';
import Camada from '@/components/ui/Camada';

// Folha com uma lista de pessoas (seguidores de uma loja ou de um utilizador). `url` devolve { items|followers|users }.
function Linha({ u }) {
  const [foto, setFoto] = useState(u.avatarUrl || '');
  useEffect(() => { if (!foto && u.id) { let v = true; fotoDoUtilizador(u.id).then((f) => v && f && setFoto(f)); return () => { v = false; }; } }, [foto, u.id]);
  const nome = u.name || u.username || 'Utilizador';
  const corpo = (<>
    {foto ? <img loading="lazy" decoding="async" className="nx-av" src={cld(foto, 96)} alt="" width="38" height="38" /> : <span className="nx-av" aria-hidden="true">{nome.charAt(0).toUpperCase()}</span>}
    <b style={{ overflowWrap: 'anywhere' }}>{nome}</b>
  </>);
  const est = { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 2px', color: 'inherit', textDecoration: 'none' };
  return u.id ? <Link href={`/pessoa/${u.username || u.id}`} style={est}>{corpo}</Link> : <div style={est}>{corpo}</div>;
}
export default function ListaPessoas({ url, titulo, vazio = 'Ainda ninguém.', fechar }) {
  const [l, setL] = useState(null), [erro, setErro] = useState(''), [q, setQ] = useState('');
  const filtrada = (l || []).filter((u) => `${u.name || ''} ${u.username || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  useEffect(() => {
    let v = true;
    request('GET', url, { params: { limit: 100 } }).then((r) => {
      const d = r?.data || {};
      const lista = Array.isArray(d) ? d : d.items || d.followers || d.users || [];
      v && setL(lista.map((it) => it.user || it.follower || it));
    }).catch((e) => { if (v) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); } });
    return () => { v = false; };
  }, [url]);
  return (
    <Camada variante="sheet" titulo={titulo} fechar={fechar}>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l === null ? <div className="empty" aria-busy="true">A carregar…</div> : !l.length ? <p className="u-caption">{vazio}</p> : <>
        {l.length > 8 && <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar pessoa" aria-label="Procurar pessoa" style={{ width: '100%', marginBottom: 8 }} />}
        {filtrada.length ? filtrada.map((u, i) => <Linha key={u.id || i} u={u} />) : <p className="u-caption">Nenhum nome corresponde.</p>}
      </>}
    </Camada>
  );
}
