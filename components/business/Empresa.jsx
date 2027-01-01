'use client';
import Link from 'next/link';
import { useRequest } from '@/lib/useRequest';
import { cld } from '@/lib/format';

export default function Empresa({ id }) {
  const { dados, erro, carregando } = useRequest(`/business/public/${encodeURIComponent(id)}`);
  if (carregando) return <div className="empty" aria-busy="true">A carregar…</div>;
  const e = dados?.empresa;
  if (!e) return <div className="empty"><h3>{erro || 'Empresa não encontrada'}</h3><Link className="btn btn-primary" href="/empresas">Ver empresas</Link></div>;
  const site = /^https?:\/\//i.test(e.website || '') ? e.website : '';
  return (
    <div className="pg-body">
      {e.coverUrl && <img src={cld(e.coverUrl, 900)} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12 }} />}
      {e.logoUrl && <img className="nx-av" src={cld(e.logoUrl, 160)} alt="" width="72" height="72" />}
      <h1>{e.nome}</h1>
      <p className="u-caption">{[e.tipo, e.categoria, e.provincia].filter(Boolean).join(' · ')}</p>
      {e.descricao && <p>{e.descricao}</p>}
      <h2 className="nx-sec">Contactos</h2>
      {e.morada && <p>{e.morada}</p>}
      {e.telefone && <p><a href={`tel:${e.telefone}`}>{e.telefone}</a></p>}
      {e.email && <p><a href={`mailto:${e.email}`}>{e.email}</a></p>}
      {site && <p><a href={site} target="_blank" rel="noopener noreferrer">{site}</a></p>}
      {dados.loja && <p><Link className="btn btn-outline" href={`/loja/${dados.loja.slug}`}>Ver a loja {dados.loja.name}</Link></p>}
      {dados.servicos?.length > 0 && <><h2 className="nx-sec">Serviços</h2>{dados.servicos.map((s) => <Link key={s.id} className="person-row" href={`/servicos/${s.id}`}><span className="u-flex1-min0">{s.name}</span><b>{Number(s.price).toLocaleString('pt-MZ')} MT</b></Link>)}</>}
      {dados.vagas?.length > 0 && <><h2 className="nx-sec">Vagas</h2>{dados.vagas.map((v) => <Link key={v.id} className="person-row" href={`/vagas?abrir=${v.id}`}><span className="u-flex1-min0">{v.title}</span><small>{v.zone}</small></Link>)}</>}
    </div>
  );
}
