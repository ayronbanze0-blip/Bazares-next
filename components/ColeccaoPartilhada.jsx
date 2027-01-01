'use client';
import { useEffect, useState } from 'react';
import { Grupo, Item } from '@/components/business/Folhas';
import { request } from '@/lib/api';

export default function ColeccaoPartilhada({ codigo }) {
  const [c, setC] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { request('GET', `/extras/coleccoes/${encodeURIComponent(codigo)}`).then((r) => setC(r?.data || null)).catch((e) => setErro(e?.message || 'Não foi possível abrir a colecção.')); }, [codigo]);
  if (erro) return <div className="empty" role="alert"><p>{erro}</p></div>;
  if (!c) return <div className="empty" aria-busy="true">A carregar…</div>;
  return (<><h1>{c.nome}</h1><p className="u-caption">Partilhada por {c.autor}</p>
    <Grupo>{(c.itens || []).map((i) => <Item key={i.url} ico="eye" t={i.t || 'Publicação'} href={i.url} />)}</Grupo></>);
}
